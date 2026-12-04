// Tradelyx — Signal validation helpers
// Direction-aware price relationship validation

import { z } from "zod";
import type { Direction } from "@/types";

const priceSchema = z
  .string()
  .regex(/^\d+(\.\d{1,8})?$/, "Must be a valid positive decimal number")
  .refine((v) => parseFloat(v) > 0, "Price must be greater than 0");

export const signalSchema = z
  .object({
    marketId: z.string().cuid("Invalid market"),
    instrumentId: z.string().cuid("Invalid instrument"),
    direction: z.enum(["BUY", "SELL"]),
    accessTier: z.enum(["FREE", "PRO"]),
    entryType: z.enum(["MARKET", "LIMIT"]),
    entryPrice: priceSchema,
    entryPriceHigh: priceSchema.optional().nullable(),
    stopLoss: priceSchema,
    timeframe: z.string().min(1).max(10),
    analysis: z.string().max(5000).optional().nullable(),
    reason: z.string().max(280, "Reason must be 280 characters or fewer").optional().nullable(),
    isBacktested: z.boolean().optional().default(false),
    targets: z
      .array(
        z.object({
          level: z.number().int().min(1).max(3),
          price: priceSchema,
        })
      )
      .min(1, "At least one take-profit target is required")
      .max(3, "Maximum 3 targets allowed"),
    overrideReason: z.string().trim().min(3).max(500).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    const entry = parseFloat(data.entryPrice);
    const sl = parseFloat(data.stopLoss);
    const isBuy = data.direction === "BUY";
    const hasOverride = !!data.overrideReason?.trim();
    const entryHigh = data.entryPriceHigh ? parseFloat(data.entryPriceHigh) : entry;

    if (data.entryPriceHigh && data.entryType !== "LIMIT") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "An entry range is only valid for a LIMIT setup",
        path: ["entryPriceHigh"],
      });
    }

    const levels = data.targets.map((target) => target.level).sort((a, b) => a - b);
    if (new Set(levels).size !== levels.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Take-profit levels must be unique",
        path: ["targets"],
      });
    }
    levels.forEach((level, index) => {
      if (level !== index + 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Take-profit levels must start at TP1 and be sequential",
          path: ["targets"],
        });
      }
    });

    // Entry range validation for LIMIT
    if (data.entryType === "LIMIT" && data.entryPriceHigh) {
      const entryHigh = parseFloat(data.entryPriceHigh);
      if (entryHigh <= entry) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Entry price high must be greater than entry price low for LIMIT range",
          path: ["entryPriceHigh"],
        });
      }
    }

    // Direction-aware stop loss validation
    if (!hasOverride) {
      if (isBuy && sl >= entry) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "For BUY signals, stop loss must be below entry price",
          path: ["stopLoss"],
        });
      }
      if (!isBuy && sl <= entryHigh) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "For SELL signals, stop loss must be above the full entry zone",
          path: ["stopLoss"],
        });
      }

      // Direction-aware take-profit validation
      data.targets.forEach((target, i) => {
        const tp = parseFloat(target.price);
        if (isBuy && tp <= entryHigh) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `TP${target.level}: For BUY signals, take-profit must be above the full entry zone`,
            path: ["targets", i, "price"],
          });
        }
        if (!isBuy && tp >= entry) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `TP${target.level}: For SELL signals, take-profit must be below entry price`,
            path: ["targets", i, "price"],
          });
        }
      });
    }
  });

export type SignalFormData = z.infer<typeof signalSchema>;

/** Validate signal price relationships without throwing */
export function validateSignalPrices(
  direction: Direction,
  entryPrice: number,
  stopLoss: number,
  targets: number[]
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const isBuy = direction === "BUY";

  if (isBuy && stopLoss >= entryPrice) {
    errors.push("BUY: Stop loss must be below entry price");
  }
  if (!isBuy && stopLoss <= entryPrice) {
    errors.push("SELL: Stop loss must be above entry price");
  }

  targets.forEach((tp, i) => {
    if (isBuy && tp <= entryPrice) {
      errors.push(`BUY: TP${i + 1} must be above entry price`);
    }
    if (!isBuy && tp >= entryPrice) {
      errors.push(`SELL: TP${i + 1} must be below entry price`);
    }
  });

  return { valid: errors.length === 0, errors };
}
