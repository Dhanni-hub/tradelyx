import { createSetupPrismaClient } from "./db-client";

const DELETE_FLAG = "--delete-demo-signals";
const CONFIRM_FLAG = "--confirm-all-signals-are-demo";
const shouldDelete = process.argv.includes(DELETE_FLAG);
const explicitlyConfirmed = process.argv.includes(CONFIRM_FLAG);

if (shouldDelete && !explicitlyConfirmed) {
  console.error(`Deletion requires both ${DELETE_FLAG} and ${CONFIRM_FLAG}.`);
  process.exit(1);
}

const prisma = createSetupPrismaClient();

function safeErrorSummary(error: unknown) {
  const parts: string[] = [];
  let current: unknown = error;

  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
    const value = current as { name?: unknown; code?: unknown; message?: unknown; cause?: unknown };
    const name = typeof value.name === "string" ? value.name : "";
    const code = typeof value.code === "string" ? value.code : "";
    const message = typeof value.message === "string" ? value.message.trim() : "";
    const detail = [name, code, message].filter(Boolean).join(" ");
    if (detail) parts.push(detail);
    current = value.cause;
  }

  return (parts.join(" <- ") || "Database error details were unavailable.")
    .replace(/postgres(?:ql)?:\/\/[^\s'"`]+/gi, "[redacted connection string]")
    .replace(/(password|secret|token)=([^\s&]+)/gi, "$1=[redacted]");
}

async function main() {
  const result = shouldDelete
    ? (await prisma.$queryRaw<Array<{ signalCount: number; notificationCount: number }>>`
        WITH signal_ids AS MATERIALIZED (
          SELECT "id" FROM "Signal"
        ), deleted_notifications AS (
          DELETE FROM "Notification"
          WHERE "signalId" IN (SELECT "id" FROM signal_ids)
          RETURNING 1
        ), deleted_signals AS (
          DELETE FROM "Signal"
          WHERE "id" IN (SELECT "id" FROM signal_ids)
          RETURNING 1
        )
        SELECT
          (SELECT COUNT(*)::int FROM deleted_signals) AS "signalCount",
          (SELECT COUNT(*)::int FROM deleted_notifications) AS "notificationCount"
      `)[0]
    : (await prisma.$queryRaw<Array<{ signalCount: number; notificationCount: number }>>`
        SELECT
          (SELECT COUNT(*)::int FROM "Signal") AS "signalCount",
          (SELECT COUNT(*)::int FROM "Notification" WHERE "signalId" IN (SELECT "id" FROM "Signal")) AS "notificationCount"
      `)[0];

  if (!result) throw new Error("Cleanup query returned no result.");

  if (shouldDelete) {
    console.log(`Removed ${result.signalCount} confirmed demo signal records and ${result.notificationCount} signal-linked in-app notifications.`);
    console.log("Users, administrator roles, subscriptions, payments, and audit logs were preserved.");
  } else {
    console.log(`Dry run: found ${result.signalCount} signal records and ${result.notificationCount} linked in-app notifications.`);
    console.log("No data was changed. To delete them after confirming every signal is demo data, run:");
    console.log("npm run db:clear-demo-signals -- --delete-demo-signals --confirm-all-signals-are-demo");
  }
}

main()
  .catch((error: unknown) => {
    console.error(`Demo signal cleanup ${shouldDelete ? "failed" : "dry run failed"}: ${safeErrorSummary(error)}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
