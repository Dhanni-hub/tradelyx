CREATE TABLE "SiteDailyMetric" (
    "id" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "publicPageViews" INTEGER NOT NULL DEFAULT 0,
    "telegramLinkClicks" INTEGER NOT NULL DEFAULT 0,
    "telegramConnections" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SiteDailyMetric_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SiteDailyMetric_day_key" ON "SiteDailyMetric"("day");
