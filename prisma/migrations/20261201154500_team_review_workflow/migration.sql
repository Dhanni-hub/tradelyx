CREATE TYPE "TeamRole" AS ENUM ('ANALYST', 'SENIOR_ANALYST', 'REVIEWER', 'PUBLISHER');

ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'SUBMITTED_FOR_REVIEW';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'RETURNED_FOR_CORRECTION';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'REJECTED';
ALTER TYPE "SignalStatus" ADD VALUE IF NOT EXISTS 'APPROVED';

ALTER TABLE "User" ADD COLUMN "teamRole" "TeamRole";

CREATE TABLE "AnalystProfile" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "profileImageUrl" TEXT,
  "biography" TEXT,
  "specialisation" TEXT NOT NULL,
  "markets" "MarketCode"[] NOT NULL DEFAULT ARRAY[]::"MarketCode"[],
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AnalystProfile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AnalystProfile_userId_key" ON "AnalystProfile"("userId");
ALTER TABLE "AnalystProfile" ADD CONSTRAINT "AnalystProfile_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
