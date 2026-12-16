// Tradelyx — Signal engine service (server-side only)
// Handles signal creation, immutable revisions, chart snapshots, publishing & outcomes.

import { prisma } from "@/lib/db/client";
import { generateSignalChartSvg } from "@/lib/charts/engine";
import { writeAuditInTransaction } from "@/lib/audit/log";
import type { SignalFormData } from "@/lib/signals/validation";
import type { AccessTier, Market, SignalOutcome } from "@/types";
import { postSignalToTelegram } from "@/lib/telegram/signal-posts";
import { sendAdminTelegramAlert } from "@/lib/telegram/admin-alerts";
import { sendTelegramToUsers } from "@/lib/telegram/member-updates";
import { hasPermission } from "@/lib/auth/session";
import { formatSignalPrice } from "@/lib/signals/format-price";
import { formatTelegramSignalMessage } from "@/lib/telegram/signal-message";
import { getSignalTelegramAudienceWhere, type SignalAudience } from "@/lib/telegram/signal-audience";
import type { Prisma } from "@prisma/client";
import { canTransitionSignal, mayApproveSignal, requiresReviewReason, type ReviewAction } from "@/lib/signals/workflow";
import { createSignalRevisionSnapshot } from "@/lib/signals/snapshot";
import { sendWebPushForNotification } from "@/lib/push/server";

type PriceValue = { toString(): string };
interface TelegramSignalSource {
  id: string;
  accessTier: AccessTier;
  direction: string;
  timeframe: string;
  entryPrice: PriceValue;
  entryPriceHigh: PriceValue | null;
  stopLoss: PriceValue;
  reason: string | null;
  analysis?: string | null;
  market: { code: Market };
  instrument: { symbol: string; pipDecimal: number };
  targets: Array<{ level: number; price: PriceValue }>;
}

async function sendTieredSignalMessage(
  signal: TelegramSignalSource,
  details: { title: string; statusLine?: string; updateNote?: string; resultR?: number; exitPrice?: number | null }
) {
  try {
    const entryValue = Number(signal.entryPrice);
    const risk = Math.abs(entryValue - Number(signal.stopLoss));
    const price = (value: PriceValue | number) => formatSignalPrice(value.toString(), signal.market.code, signal.instrument.symbol, signal.instrument.pipDecimal);
    const targets = signal.targets.map((target) => ({ level: target.level, price: price(target.price) }));
    const riskRewardByTarget = risk > 0
      ? signal.targets.map((target) => `TP${target.level} R:R: 1:${(Math.abs(Number(target.price) - entryValue) / risk).toFixed(2)}`)
      : [];
    const url = `${(process.env.APP_URL ?? "").replace(/\/$/, "")}/signals/${signal.id}`;
    const audiences: SignalAudience[] = signal.accessTier === "PRO" ? ["PRO"] : ["FREE", "PRO"];

    for (const audience of audiences) {
      const where = getSignalTelegramAudienceWhere(signal.accessTier, audience, new Date());
      if (!where) continue;
      const recipients = await prisma.user.findMany({ where, select: { id: true } });
      if (!recipients.length) continue;

      const entry = `${price(signal.entryPrice)}${signal.entryPriceHigh ? ` – ${price(signal.entryPriceHigh)}` : ""}`;
      const resultLine = details.resultR === undefined
        ? undefined
        : `Result: ${details.statusLine ?? "Closed"} · ${details.resultR >= 0 ? "+" : ""}${details.resultR.toFixed(2)}R${details.exitPrice ? ` · Exit: ${price(details.exitPrice)}` : ""}`;
      const message = formatTelegramSignalMessage({
        title: details.title,
        symbol: signal.instrument.symbol,
        market: signal.market.code,
        direction: signal.direction,
        access: signal.accessTier,
        audience,
        timeframe: signal.timeframe,
        entry,
        stopLoss: price(signal.stopLoss),
        targets,
        reason: signal.reason,
        advancedAnalysis: signal.analysis,
        riskRewardByTarget,
        statusLine: details.statusLine,
        resultLine,
        updateNote: details.updateNote,
        url,
      });
      await sendTelegramToUsers(recipients.map(({ id }) => id), message);
    }
  } catch (error) {
    console.error("Could not send tiered Telegram signal update:", error instanceof Error ? error.message : "Unknown error");
  }
}

async function createReviewNotification(
  tx: Prisma.TransactionClient,
  signal: { id: string; authorId: string; instrumentId: string; direction: string },
  actorId: string,
  title: string,
  body: string,
) {
  const team = await tx.user.findMany({
    where: {
      isActive: true,
      OR: [
        { id: signal.authorId },
        { permissions: { some: { revokedAt: null, permission: { code: { in: ["signals.review", "signals.approve", "signals.publish", "SIGNALS_PUBLISH"] } } } } },
      ],
    },
    select: { id: true },
  });
  if (!team.length) return [] as string[];
  const notification = await tx.notification.create({ data: { title, body, createdBy: actorId, signalId: signal.id } });
  await tx.notificationDelivery.createMany({
    data: team.map((user) => ({ notificationId: notification.id, userId: user.id })),
    skipDuplicates: true,
  });
  return team.map((user) => user.id);
}

async function createSignalAudienceNotification(
  tx: Prisma.TransactionClient,
  signal: { id: string; accessTier: AccessTier },
  actorId: string,
  title: string,
  body: string,
  category: "SIGNALS" | "SIGNAL_UPDATES",
) {
  const now = new Date();
  const recipients = signal.accessTier === "FREE"
    ? await tx.user.findMany({ where: { isActive: true }, select: { id: true } })
    : await tx.user.findMany({
        where: {
          isActive: true,
          OR: [
            { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
            { subscriptions: { some: { plan: { code: "PRO" }, status: { in: ["ACTIVE", "COMPLIMENTARY"] }, expiresAt: { gt: now } } } },
          ],
        },
        select: { id: true },
      });
  if (!recipients.length) return null;

  const notification = await tx.notification.create({
    data: { title, body, category, targetTier: signal.accessTier, signalId: signal.id, createdBy: actorId },
  });
  await tx.notificationDelivery.createMany({
    data: recipients.map(({ id }) => ({ notificationId: notification.id, userId: id })),
    skipDuplicates: true,
  });
  return notification.id;
}

async function buildChartSvgForSignal(params: {
  marketCode: "FOREX" | "CRYPTO" | "STOCKS";
  instrumentSymbol: string;
  pipDecimal: number;
  direction: "BUY" | "SELL";
  entryType: "MARKET" | "LIMIT";
  entryPrice: number;
  entryPriceHigh: number | null;
  stopLoss: number;
  targets: { level: number; price: number }[];
  timeframe: string;
}) {
  return generateSignalChartSvg({
    instrument: params.instrumentSymbol,
    market: params.marketCode,
    direction: params.direction,
    entryType: params.entryType,
    entryPrice: params.entryPrice,
    entryPriceHigh: params.entryPriceHigh,
    stopLoss: params.stopLoss,
    targets: params.targets,
    timeframe: params.timeframe,
    pipDecimal: params.pipDecimal,
  });
}

export async function createSignal(
  data: SignalFormData,
  actorId: string,
  ipAddress?: string
) {
  const [market, instrument] = await Promise.all([
    prisma.market.findUnique({ where: { id: data.marketId } }),
    prisma.instrument.findUnique({ where: { id: data.instrumentId } }),
  ]);

  if (!market || !instrument) {
    throw new Error("Invalid market or instrument");
  }
  if (instrument.marketId !== market.id) {
    throw new Error("The selected instrument does not belong to the selected market");
  }

  const svgData = await buildChartSvgForSignal({
    marketCode: market.code,
    instrumentSymbol: instrument.symbol,
    pipDecimal: instrument.pipDecimal,
    direction: data.direction,
    entryType: data.entryType,
    entryPrice: parseFloat(data.entryPrice),
    entryPriceHigh: data.entryPriceHigh ? parseFloat(data.entryPriceHigh) : null,
    stopLoss: parseFloat(data.stopLoss),
    targets: data.targets.map((t) => ({
      level: t.level,
      price: parseFloat(t.price),
    })),
    timeframe: data.timeframe,
  });

  const signal = await prisma.$transaction(async (tx) => {
    const created = await tx.signal.create({
      data: {
        marketId: data.marketId,
        instrumentId: data.instrumentId,
        direction: data.direction,
        accessTier: data.accessTier,
        entryType: data.entryType,
        entryPrice: data.entryPrice,
        entryPriceHigh: data.entryPriceHigh ?? null,
        stopLoss: data.stopLoss,
        timeframe: data.timeframe,
        analysis: data.analysis ?? null,
        reason: data.reason ?? null,
        isBacktested: data.isBacktested,
        overrideReason: data.overrideReason ?? null,
        status: "DRAFT",
        outcome: "UNRESOLVED",
        authorId: actorId,
        targets: {
          create: data.targets.map((t) => ({
            level: t.level,
            price: t.price,
          })),
        },
      },
      include: { targets: true },
    });

    const revision = await tx.signalRevision.create({
      data: {
        signalId: created.id,
        revisionNum: 1,
        snapshot: createSignalRevisionSnapshot(created) as Prisma.InputJsonValue,
        changeNote: "Initial draft created",
        authorId: actorId,
      },
    });

    await tx.signalChartSnapshot.create({
      data: {
        signalId: created.id,
        revisionId: revision.id,
        svgData,
      },
    });

    await writeAuditInTransaction(tx, {
      actorId,
      action: "SIGNAL_CREATED",
      entityType: "Signal",
      entityId: created.id,
      metadata: { instrument: instrument.symbol, direction: data.direction, accessTier: data.accessTier },
      ipAddress,
    });

    return created;
  });

  return signal;
}

export async function updateSignal(
  signalId: string,
  data: SignalFormData,
  actorId: string,
  changeNote?: string,
  ipAddress?: string
) {
  const existing = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      market: true,
      instrument: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!existing) throw new Error("Signal not found");
  if (!["DRAFT", "RETURNED_FOR_CORRECTION", "ACTIVE"].includes(existing.status)) {
    throw new Error("This signal cannot be edited in its current workflow state");
  }
  if (existing.status === "ACTIVE" && (!(await hasPermission(actorId, "signals.edit_any")) || !(await hasPermission(actorId, "signals.review")))) {
    throw new Error("Published signals can only be changed by an authorized reviewer or Super Admin");
  }
  if (existing.status === "ACTIVE" && (changeNote?.trim().length ?? 0) < 3) {
    throw new Error("A reason of at least 3 characters is required for a published signal change");
  }

  const [market, instrument] = await Promise.all([
    prisma.market.findUnique({ where: { id: data.marketId } }),
    prisma.instrument.findUnique({ where: { id: data.instrumentId } }),
  ]);

  if (!market || !instrument) {
    throw new Error("Invalid market or instrument");
  }
  if (instrument.marketId !== market.id) {
    throw new Error("The selected instrument does not belong to the selected market");
  }

  const svgData = await buildChartSvgForSignal({
    marketCode: market.code,
    instrumentSymbol: instrument.symbol,
    pipDecimal: instrument.pipDecimal,
    direction: data.direction,
    entryType: data.entryType,
    entryPrice: parseFloat(data.entryPrice),
    entryPriceHigh: data.entryPriceHigh ? parseFloat(data.entryPriceHigh) : null,
    stopLoss: parseFloat(data.stopLoss),
    targets: data.targets.map((t) => ({
      level: t.level,
      price: parseFloat(t.price),
    })),
    timeframe: data.timeframe,
  });

  const nextRevNum = (existing.revisions[0]?.revisionNum ?? 0) + 1;
  const updateResult = await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({ where: { id: signalId, status: existing.status }, data: { updatedAt: new Date() } });
    if (claimed.count !== 1) throw new Error("Signal changed while you were editing it. Reload and try again.");
    await tx.signalTarget.deleteMany({ where: { signalId } });

    const sig = await tx.signal.update({
      where: { id: signalId },
      data: {
        marketId: data.marketId,
        instrumentId: data.instrumentId,
        direction: data.direction,
        accessTier: data.accessTier,
        entryType: data.entryType,
        entryPrice: data.entryPrice,
        entryPriceHigh: data.entryPriceHigh ?? null,
        stopLoss: data.stopLoss,
        timeframe: data.timeframe,
        analysis: data.analysis ?? null,
        reason: data.reason ?? null,
        isBacktested: data.isBacktested,
        overrideReason: data.overrideReason ?? null,
        targets: {
          create: data.targets.map((t) => ({
            level: t.level,
            price: t.price,
          })),
        },
      },
      include: { targets: true },
    });

    const revision = await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: createSignalRevisionSnapshot(sig) as Prisma.InputJsonValue,
        changeNote: changeNote?.trim() || (existing.status === "ACTIVE" ? "Published signal change" : "Draft updated"),
        authorId: actorId,
      },
    });

    await tx.signalChartSnapshot.create({
      data: {
        signalId: sig.id,
        revisionId: revision.id,
        svgData,
      },
    });

    let notificationId: string | null = null;
    if (existing.status === "ACTIVE") {
      const now = new Date();
      const eligibleUsers = sig.accessTier === "FREE"
        ? await tx.user.findMany({ where: { isActive: true }, select: { id: true } })
        : await tx.user.findMany({
            where: {
              isActive: true,
              OR: [
                { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
                { subscriptions: { some: { plan: { code: "PRO" }, status: { in: ["ACTIVE", "COMPLIMENTARY"] }, expiresAt: { gt: now } } } },
              ],
            },
            select: { id: true },
          });
      if (eligibleUsers.length) {
        const notification = await tx.notification.create({
          data: {
            title: `Signal updated: ${instrument.symbol} ${sig.direction}`,
            body: changeNote?.trim() || "The active setup has updated levels or analysis.",
            targetTier: sig.accessTier,
            category: "SIGNAL_UPDATES",
            signalId: sig.id,
            createdBy: actorId,
          },
        });
        notificationId = notification.id;
        await tx.notificationDelivery.createMany({
          data: eligibleUsers.map((user) => ({ notificationId: notification.id, userId: user.id })),
          skipDuplicates: true,
        });
      }
    }

    await writeAuditInTransaction(tx, {
      actorId,
      action: "SIGNAL_UPDATED",
      entityType: "Signal",
      entityId: signalId,
      metadata: {
        revisionNum: nextRevNum,
        changeNote: changeNote?.trim() || null,
        previous: { entryPrice: existing.entryPrice.toString(), stopLoss: existing.stopLoss.toString(), direction: existing.direction, instrumentId: existing.instrumentId },
        current: { entryPrice: sig.entryPrice.toString(), stopLoss: sig.stopLoss.toString(), direction: sig.direction, instrumentId: sig.instrumentId },
      },
      ipAddress,
    });

    return { signal: sig, notificationId };
  });

  const updated = updateResult.signal;

  if (existing.status === "ACTIVE") {
    if (updateResult.notificationId) await sendWebPushForNotification(updateResult.notificationId);
    await sendTieredSignalMessage(
      { ...updated, market, instrument },
      { title: "signal update", statusLine: "Active setup updated", updateNote: changeNote?.trim() || "The active setup has changed." },
    );
  }

  return updated;
}

export async function submitSignalForReview(signalId: string, actorId: string, ipAddress?: string) {
  const signal = await prisma.signal.findUnique({ where: { id: signalId }, include: { targets: true, revisions: { orderBy: { revisionNum: "desc" }, take: 1 }, instrument: true } });
  if (!signal) throw new Error("Signal not found");
  if (!canTransitionSignal(signal.status, "SUBMITTED_FOR_REVIEW")) throw new Error("Only a draft or returned signal can be submitted");
  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({ where: { id: signalId, status: signal.status }, data: { status: "SUBMITTED_FOR_REVIEW" } });
    if (claimed.count !== 1) throw new Error("Signal changed before it could be submitted");
    const current = await tx.signal.findUniqueOrThrow({ where: { id: signalId }, include: { targets: true } });
    await tx.signalRevision.create({ data: { signalId, revisionNum: nextRevNum, snapshot: createSignalRevisionSnapshot(current) as Prisma.InputJsonValue, changeNote: "Submitted for review", authorId: actorId } });
    await createReviewNotification(tx, signal, actorId, `Signal needs review: ${signal.instrument.symbol}`, "A signal was submitted for review.");
    await writeAuditInTransaction(tx, { actorId, action: "SIGNAL_SUBMITTED_FOR_REVIEW", entityType: "Signal", entityId: signalId, metadata: { from: signal.status, to: "SUBMITTED_FOR_REVIEW" }, ipAddress });
  });
}

export async function reviewSignal(signalId: string, action: ReviewAction, actorId: string, reason = "", ipAddress?: string) {
  const signal = await prisma.signal.findUnique({ where: { id: signalId }, include: { targets: true, revisions: { orderBy: { revisionNum: "desc" }, take: 1 }, instrument: true } });
  if (!signal) throw new Error("Signal not found");
  if (signal.status !== "SUBMITTED_FOR_REVIEW") throw new Error("Only submitted signals can be reviewed");
  if (action === "APPROVE") {
    const canApproveOwn = actorId === signal.authorId && await hasPermission(actorId, "signals.approve_own");
    if (!mayApproveSignal(actorId, signal.authorId, canApproveOwn)) throw new Error("You do not have permission to approve this signal");
  }
  if (requiresReviewReason(action) && reason.trim().length < 3) throw new Error("A reason of at least 3 characters is required");
  const nextStatus = action === "APPROVE" ? "APPROVED" : action === "REJECT" ? "REJECTED" : "RETURNED_FOR_CORRECTION";
  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({ where: { id: signalId, status: "SUBMITTED_FOR_REVIEW" }, data: { status: nextStatus } });
    if (claimed.count !== 1) throw new Error("Signal review was already completed");
    const current = await tx.signal.findUniqueOrThrow({ where: { id: signalId }, include: { targets: true } });
    await tx.signalRevision.create({ data: { signalId, revisionNum: nextRevNum, snapshot: createSignalRevisionSnapshot(current) as Prisma.InputJsonValue, changeNote: action === "APPROVE" ? "Approved for publication" : `${action === "REJECT" ? "Rejected" : "Returned for correction"}: ${reason.trim()}`, authorId: actorId } });
    await createReviewNotification(tx, signal, actorId, `Signal ${action.toLowerCase()}: ${signal.instrument.symbol}`, reason.trim() || "Signal approved and ready for publication.");
    await writeAuditInTransaction(tx, { actorId, action: `SIGNAL_${action === "RETURN" ? "RETURNED" : action === "REJECT" ? "REJECTED" : "APPROVED"}`, entityType: "Signal", entityId: signalId, metadata: { from: signal.status, to: nextStatus, reason: reason.trim() || null }, ipAddress });
  });
}

export async function publishSignal(
  signalId: string,
  actorId: string,
  ipAddress?: string
) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      market: { select: { code: true } },
      instrument: true,
      targets: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!signal) throw new Error("Signal not found");
  if (signal.status !== "APPROVED") {
    throw new Error("Only approved signals can be published");
  }

  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  const now = new Date();
  const publishResult = await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({ where: { id: signalId, status: "APPROVED" }, data: { status: "ACTIVE", publishedAt: now } });
    if (claimed.count !== 1) throw new Error("Signal was already published or changed");
    const sig = await tx.signal.findUniqueOrThrow({
      where: { id: signalId },
      include: { targets: true },
    });

    await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: createSignalRevisionSnapshot(sig) as Prisma.InputJsonValue,
        changeNote: "Signal published to members",
        authorId: actorId,
      },
    });

    // Dispatch notifications to eligible users
    const eligibleUsers =
      sig.accessTier === "FREE"
        ? await tx.user.findMany({
            where: { isActive: true },
            select: { id: true },
          })
        : await tx.user.findMany({
            where: {
              isActive: true,
              OR: [
                { role: { in: ["ADMIN", "SUPER_ADMIN"] } },
                {
                  subscriptions: {
                    some: {
                      plan: { code: "PRO" },
                      status: { in: ["ACTIVE", "COMPLIMENTARY"] },
                      expiresAt: { gt: now },
                    },
                  },
                },
              ],
            },
            select: { id: true },
          });
    let notificationId: string | null = null;
    if (eligibleUsers.length > 0) {
      const notif = await tx.notification.create({
        data: {
          title: `New ${sig.accessTier} Signal: ${signal.instrument.symbol} ${sig.direction}`,
          body: `${sig.entryType} setup on ${sig.timeframe} timeframe is now active.`,
          targetTier: sig.accessTier,
          category: "SIGNALS",
          signalId: sig.id,
          createdBy: actorId,
        },
      });
      notificationId = notif.id;

      await tx.notificationDelivery.createMany({
        data: eligibleUsers.map((u) => ({
          notificationId: notif.id,
          userId: u.id,
        })),
        skipDuplicates: true,
      });
    }

    await writeAuditInTransaction(tx, {
      actorId,
      action: "SIGNAL_PUBLISHED",
      entityType: "Signal",
      entityId: signalId,
      metadata: { instrument: signal.instrument.symbol, accessTier: signal.accessTier },
      ipAddress,
    });

    return { signal: sig, notificationId };
  });

  const published = publishResult.signal;

  if (publishResult.notificationId) await sendWebPushForNotification(publishResult.notificationId);
  await postSignalToTelegram(signal.id, "PUBLISHED");
  await sendAdminTelegramAlert(`TRADElyx · Signal published\n${signal.instrument.symbol} · ${signal.market.code} · ${published.direction}\nAccess: ${published.accessTier}`);
  await sendTieredSignalMessage(
    { ...published, market: signal.market, instrument: signal.instrument },
    { title: "signal published", statusLine: "Setup is now active" },
  );

  return published;
}

export async function completeSignal(
  signalId: string,
  outcome: SignalOutcome,
  requestedExitPrice: number | null,
  actorId: string,
  ipAddress?: string,
  requestedActualEntryPrice: number | null = null
) {
  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      market: { select: { code: true } },
      instrument: { select: { symbol: true, pipDecimal: true } },
      targets: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!signal) throw new Error("Signal not found");
  if (signal.status !== "ACTIVE") {
    throw new Error("Only active signals can be closed");
  }

  const targetLevel = outcome === "TP1" ? 1 : outcome === "TP2" ? 2 : outcome === "TP3" ? 3 : null;
  const target = targetLevel === null ? null : signal.targets.find((item) => item.level === targetLevel);
  if (targetLevel !== null && !target) throw new Error(`TP${targetLevel} is not configured for this signal`);
  if (outcome === "MANUALLY_CLOSED" && (requestedExitPrice === null || !Number.isFinite(requestedExitPrice) || requestedExitPrice <= 0)) {
    throw new Error("Enter a valid exit price to close manually");
  }
  if (signal.entryType === "LIMIT" && requestedActualEntryPrice === null) {
    throw new Error("Record the actual fill price before closing a LIMIT signal");
  }

  const actualEntryPrice = requestedActualEntryPrice ?? Number(signal.entryPrice);
  if (!Number.isFinite(actualEntryPrice) || actualEntryPrice <= 0) {
    throw new Error("Enter a valid positive actual fill price");
  }
  if (
    signal.entryPriceHigh &&
    (actualEntryPrice < Number(signal.entryPrice) || actualEntryPrice > Number(signal.entryPriceHigh))
  ) {
    throw new Error("The actual fill price must be within the signal entry zone");
  }

  const exitPrice = target ? Number(target.price) : outcome === "STOP_LOSS" ? Number(signal.stopLoss) : outcome === "BREAKEVEN" ? actualEntryPrice : requestedExitPrice;
  const risk = Math.abs(actualEntryPrice - Number(signal.stopLoss));
  if (!exitPrice || risk <= 0) throw new Error("Signal entry and stop loss must define a non-zero risk");
  const signedMove = (exitPrice - actualEntryPrice) * (signal.direction === "BUY" ? 1 : -1);
  const resultR = Number((signedMove / risk).toFixed(4));
  const nextStatus = outcome === "TP1" ? "TP1_HIT"
    : outcome === "TP2" ? "TP2_HIT"
      : outcome === "TP3" ? "TP3_HIT"
        : outcome === "STOP_LOSS" ? "SL_HIT" : "CLOSED_MANUAL";

  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  const now = new Date();

  const completionResult = await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({
      where: { id: signalId, status: "ACTIVE" },
      data: {
        status: nextStatus,
        outcome,
        actualEntryPrice: requestedActualEntryPrice?.toFixed(8) ?? null,
        completedAt: now,
        closedAt: now,
        resultR: resultR.toFixed(4),
      },
    });
    if (claimed.count !== 1) throw new Error("This signal was already closed");

    if (targetLevel !== null) {
      await tx.signalTarget.updateMany({
        where: { signalId, level: { lte: targetLevel } },
        data: { hit: true, hitAt: now },
      });
    }
    const sig = await tx.signal.findUniqueOrThrow({ where: { id: signalId }, include: { targets: true } });

    await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: createSignalRevisionSnapshot(sig) as Prisma.InputJsonValue,
        changeNote: `Signal closed (${outcome}) with fill ${actualEntryPrice}; exit ${exitPrice}; result ${resultR.toFixed(2)}R`,
        authorId: actorId,
      },
    });

    const notificationId = await createSignalAudienceNotification(
      tx,
      sig,
      actorId,
      `Signal result: ${signal.instrument.symbol}`,
      `${outcome} · ${resultR >= 0 ? "+" : ""}${resultR.toFixed(2)}R`,
      "SIGNAL_UPDATES",
    );
    await writeAuditInTransaction(tx, {
      actorId,
      action: "SIGNAL_COMPLETED",
      entityType: "Signal",
      entityId: signalId,
      metadata: { outcome, exitPrice, actualEntryPrice: requestedActualEntryPrice, resultR },
      ipAddress,
    });

    return { signal: sig, notificationId };
  });

  const completed = completionResult.signal;

  if (completionResult.notificationId) await sendWebPushForNotification(completionResult.notificationId);
  await postSignalToTelegram(signalId, "CLOSED");
  await sendAdminTelegramAlert(`TRADElyx · Signal closed\n${signal.instrument.symbol} · ${signal.direction}\nOutcome: ${outcome} · ${resultR >= 0 ? "+" : ""}${resultR.toFixed(2)}R`);
  const outcomeLabel = outcome === "STOP_LOSS" ? "Stop loss hit" : outcome === "MANUALLY_CLOSED" ? "Manually closed" : outcome === "BREAKEVEN" ? "Breakeven" : `${outcome} hit`;
  await sendTieredSignalMessage(
    { ...completed, market: signal.market, instrument: signal.instrument },
    { title: "signal result", statusLine: outcomeLabel, resultR, exitPrice },
  );

  return completed;
}

export async function cancelSignal(
  signalId: string,
  cancelReason: string,
  actorId: string,
  ipAddress?: string
) {
  if (!cancelReason.trim()) {
    throw new Error("Cancellation reason is required");
  }

  const signal = await prisma.signal.findUnique({
    where: { id: signalId },
    include: {
      market: { select: { code: true } },
      instrument: { select: { symbol: true, pipDecimal: true } },
      targets: true,
      revisions: { orderBy: { revisionNum: "desc" }, take: 1 },
    },
  });

  if (!signal) throw new Error("Signal not found");
  if (!canTransitionSignal(signal.status, "CANCELLED")) {
    throw new Error("This signal cannot be cancelled in its current state");
  }

  const nextRevNum = (signal.revisions[0]?.revisionNum ?? 0) + 1;
  const now = new Date();

  const cancellationResult = await prisma.$transaction(async (tx) => {
    const claimed = await tx.signal.updateMany({ where: { id: signalId, status: signal.status }, data: {
        status: "CANCELLED",
        cancelledAt: now,
        closedAt: now,
        cancelReason: cancelReason.trim(),
      } });
    if (claimed.count !== 1) throw new Error("Signal status changed before cancellation");
    const sig = await tx.signal.findUniqueOrThrow({ where: { id: signalId }, include: { targets: true } });

    await tx.signalRevision.create({
      data: {
        signalId: sig.id,
        revisionNum: nextRevNum,
        snapshot: createSignalRevisionSnapshot(sig) as Prisma.InputJsonValue,
        changeNote: `Signal cancelled: ${cancelReason.trim()}`,
        authorId: actorId,
      },
    });

    let notificationId: string | null = null;
    if (signal.status === "ACTIVE" && signal.publishedAt) {
      notificationId = await createSignalAudienceNotification(
        tx,
        sig,
        actorId,
        `Signal cancelled: ${signal.instrument.symbol}`,
        cancelReason.trim(),
        "SIGNAL_UPDATES",
      );
    }
    await writeAuditInTransaction(tx, {
      actorId,
      action: "SIGNAL_CANCELLED",
      entityType: "Signal",
      entityId: signalId,
      metadata: { cancelReason: cancelReason.trim() },
      ipAddress,
    });

    return { signal: sig, notificationId };
  });

  const cancelled = cancellationResult.signal;

  await sendAdminTelegramAlert(`TRADElyx · Signal cancelled\n${signal.instrument.symbol} · ${signal.market.code} · ${signal.direction}`);
  if (signal.status === "ACTIVE" && signal.publishedAt) {
    if (cancellationResult.notificationId) await sendWebPushForNotification(cancellationResult.notificationId);
    await postSignalToTelegram(signalId, "CANCELLED");
    await sendTieredSignalMessage(
      { ...cancelled, market: signal.market, instrument: signal.instrument },
      { title: "signal update", statusLine: "This setup was cancelled.", updateNote: cancelReason.trim() },
    );
  }

  return cancelled;
}
