CREATE TYPE "NotificationCategory" AS ENUM (
  'SIGNALS',
  'SIGNAL_UPDATES',
  'MARKET_NEWS',
  'ANNOUNCEMENTS'
);

CREATE TYPE "PushDeliveryStatus" AS ENUM (
  'PENDING',
  'SENT',
  'FAILED',
  'SUPPRESSED'
);

ALTER TABLE "Notification"
  ADD COLUMN "category" "NotificationCategory" NOT NULL DEFAULT 'ANNOUNCEMENTS',
  ADD COLUMN "sourceName" TEXT,
  ADD COLUMN "sourceUrl" TEXT,
  ADD COLUMN "sourcePublishedAt" TIMESTAMP(3),
  ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "NotificationPreference" (
  "userId" TEXT NOT NULL,
  "allEnabled" BOOLEAN NOT NULL DEFAULT true,
  "signals" BOOLEAN NOT NULL DEFAULT true,
  "signalUpdates" BOOLEAN NOT NULL DEFAULT true,
  "marketNews" BOOLEAN NOT NULL DEFAULT true,
  "announcements" BOOLEAN NOT NULL DEFAULT true,
  "quietHoursStart" VARCHAR(5),
  "quietHoursEnd" VARCHAR(5),
  "timeZone" TEXT NOT NULL DEFAULT 'Africa/Lagos',
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("userId"),
  CONSTRAINT "NotificationPreference_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PushSubscription" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "endpointHash" VARCHAR(64) NOT NULL,
  "endpointCiphertext" TEXT NOT NULL,
  "p256dhCiphertext" TEXT NOT NULL,
  "authCiphertext" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PushSubscription_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PushDelivery" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "subscriptionId" TEXT,
  "notificationId" TEXT,
  "dedupeKey" VARCHAR(255) NOT NULL,
  "status" "PushDeliveryStatus" NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "sentAt" TIMESTAMP(3),
  "error" VARCHAR(500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "PushDelivery_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PushDelivery_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PushDelivery_subscriptionId_fkey"
    FOREIGN KEY ("subscriptionId") REFERENCES "PushSubscription"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "PushDelivery_notificationId_fkey"
    FOREIGN KEY ("notificationId") REFERENCES "Notification"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "PushSubscription_endpointHash_key" ON "PushSubscription"("endpointHash");
CREATE INDEX "PushSubscription_userId_idx" ON "PushSubscription"("userId");
CREATE INDEX "PushSubscription_expiresAt_idx" ON "PushSubscription"("expiresAt");
CREATE UNIQUE INDEX "PushDelivery_dedupeKey_key" ON "PushDelivery"("dedupeKey");
CREATE INDEX "PushDelivery_notificationId_idx" ON "PushDelivery"("notificationId");
CREATE INDEX "PushDelivery_status_createdAt_idx" ON "PushDelivery"("status", "createdAt");
CREATE INDEX "PushDelivery_userId_status_createdAt_idx" ON "PushDelivery"("userId", "status", "createdAt");
