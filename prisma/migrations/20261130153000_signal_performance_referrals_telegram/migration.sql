ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'TP1_HIT';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'TP2_HIT';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'TP3_HIT';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'SL_HIT';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'CLOSED_MANUAL';

CREATE TYPE "TelegramPostEvent" AS ENUM ('PUBLISHED', 'CLOSED');
CREATE TYPE "TelegramPostStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

ALTER TABLE "Signal"
  ADD COLUMN "reason" VARCHAR(280),
  ADD COLUMN "closedAt" TIMESTAMP(3),
  ADD COLUMN "resultR" DECIMAL(10,4),
  ADD COLUMN "isBacktested" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "Signal_isBacktested_closedAt_idx" ON "Signal"("isBacktested", "closedAt");

ALTER TABLE "User" ADD COLUMN "referralCode" TEXT;
ALTER TABLE "User" ADD COLUMN "referredById" TEXT;

UPDATE "User"
SET "referralCode" = 'TLX-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))
WHERE "referralCode" IS NULL;

ALTER TABLE "User" ALTER COLUMN "referralCode" SET NOT NULL;
CREATE UNIQUE INDEX "User_referralCode_key" ON "User"("referralCode");
CREATE INDEX "User_referredById_idx" ON "User"("referredById");
ALTER TABLE "User" ADD CONSTRAINT "User_referredById_fkey"
  FOREIGN KEY ("referredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "Signal"
SET "closedAt" = COALESCE("completedAt", "updatedAt")
WHERE "status" = 'COMPLETED' AND "closedAt" IS NULL;

UPDATE "Signal"
SET "closedAt" = COALESCE("cancelledAt", "updatedAt")
WHERE "status" = 'CANCELLED' AND "closedAt" IS NULL;

UPDATE "Signal" AS s
SET "resultR" = CASE
  WHEN s."outcome" = 'STOP_LOSS' THEN -1
  WHEN s."outcome" = 'BREAKEVEN' THEN 0
  WHEN s."outcome" IN ('TP1', 'TP2', 'TP3') THEN (
    SELECT ABS(t."price" - s."entryPrice") / NULLIF(ABS(s."entryPrice" - s."stopLoss"), 0)
    FROM "SignalTarget" AS t
    WHERE t."signalId" = s."id"
      AND t."level" = CASE s."outcome" WHEN 'TP1' THEN 1 WHEN 'TP2' THEN 2 ELSE 3 END
  )
  ELSE NULL
END
WHERE s."status" = 'COMPLETED' AND s."resultR" IS NULL;

CREATE TABLE "SignalTelegramPost" (
  "id" TEXT NOT NULL,
  "signalId" TEXT NOT NULL,
  "event" "TelegramPostEvent" NOT NULL,
  "status" "TelegramPostStatus" NOT NULL DEFAULT 'PENDING',
  "telegramMessageId" TEXT,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" TIMESTAMP(3),
  CONSTRAINT "SignalTelegramPost_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SignalTelegramPost_signalId_event_key" ON "SignalTelegramPost"("signalId", "event");
CREATE INDEX "SignalTelegramPost_status_createdAt_idx" ON "SignalTelegramPost"("status", "createdAt");
ALTER TABLE "SignalTelegramPost" ADD CONSTRAINT "SignalTelegramPost_signalId_fkey"
  FOREIGN KEY ("signalId") REFERENCES "Signal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
