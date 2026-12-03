// Tradelyx - repeatable seed for initial markets, plans, permissions and defaults.
// Run after migration: npm run db:seed

import { createSetupPrismaClient } from "../scripts/db-client";

const prisma = createSetupPrismaClient();

const PERMISSIONS = [
  { code: "SIGNALS_READ", description: "View all signals including drafts" },
  { code: "SIGNALS_CREATE", description: "Create new signals" },
  { code: "SIGNALS_UPDATE", description: "Edit existing signals" },
  { code: "SIGNALS_PUBLISH", description: "Publish and manage signal status" },
  { code: "USERS_READ", description: "View user list and details" },
  { code: "USERS_MANAGE", description: "Deactivate and manage users" },
  { code: "SUBSCRIPTIONS_READ", description: "View subscription data" },
  { code: "SUBSCRIPTIONS_MANAGE", description: "Grant, revoke and manage subscriptions" },
  { code: "PAYMENTS_READ", description: "View payment records" },
  { code: "CONTENT_MANAGE", description: "Edit website content" },
  { code: "NOTIFICATIONS_SEND", description: "Send notifications to users" },
  { code: "signals.read", description: "View published and assigned signals" },
  { code: "signals.create", description: "Create signal drafts" },
  { code: "signals.edit_own", description: "Edit own draft or returned signals" },
  { code: "signals.edit_any", description: "Edit any non-final signal" },
  { code: "signals.submit_review", description: "Submit signals for review" },
  { code: "signals.review", description: "Return or reject submitted signals" },
  { code: "signals.approve", description: "Approve signals for publication" },
  { code: "signals.approve_own", description: "Approve signals authored by the current analyst" },
  { code: "signals.publish", description: "Publish approved signals" },
  { code: "signals.cancel", description: "Cancel non-final or active signals" },
  { code: "analysts.manage", description: "Manage analyst profiles and team access" },
  { code: "performance.view", description: "View signal performance records" },
  { code: "administrators.manage", description: "Manage delegated administrators" },
  { code: "audit_logs.view", description: "View immutable audit records" },
];

const MARKETS = [
  {
    code: "FOREX" as const,
    name: "Forex",
    description: "Foreign exchange currency pairs",
    instruments: [
      { symbol: "EURUSD", name: "Euro / US Dollar", pipDecimal: 4 },
      { symbol: "GBPUSD", name: "British Pound / US Dollar", pipDecimal: 4 },
      { symbol: "USDJPY", name: "US Dollar / Japanese Yen", pipDecimal: 2 },
      { symbol: "USDCHF", name: "US Dollar / Swiss Franc", pipDecimal: 4 },
      { symbol: "AUDUSD", name: "Australian Dollar / US Dollar", pipDecimal: 4 },
      { symbol: "USDCAD", name: "US Dollar / Canadian Dollar", pipDecimal: 4 },
      { symbol: "NZDUSD", name: "New Zealand Dollar / US Dollar", pipDecimal: 4 },
      { symbol: "GBPJPY", name: "British Pound / Japanese Yen", pipDecimal: 2 },
      { symbol: "EURJPY", name: "Euro / Japanese Yen", pipDecimal: 2 },
      { symbol: "XAUUSD", name: "Gold / US Dollar", pipDecimal: 2 },
    ],
  },
  {
    code: "CRYPTO" as const,
    name: "Cryptocurrency",
    description: "Digital asset trading pairs",
    instruments: [
      { symbol: "BTCUSDT", name: "Bitcoin / Tether", pipDecimal: 2 },
      { symbol: "ETHUSDT", name: "Ethereum / Tether", pipDecimal: 2 },
      { symbol: "BNBUSDT", name: "BNB / Tether", pipDecimal: 3 },
      { symbol: "SOLUSDT", name: "Solana / Tether", pipDecimal: 3 },
      { symbol: "XRPUSDT", name: "XRP / Tether", pipDecimal: 4 },
      { symbol: "ADAUSDT", name: "Cardano / Tether", pipDecimal: 4 },
      { symbol: "DOGEUSDT", name: "Dogecoin / Tether", pipDecimal: 5 },
    ],
  },
  {
    code: "STOCKS" as const,
    name: "Stocks",
    description: "Global equity instruments",
    instruments: [
      { symbol: "AAPL", name: "Apple Inc.", pipDecimal: 2 },
      { symbol: "GOOGL", name: "Alphabet Inc.", pipDecimal: 2 },
      { symbol: "MSFT", name: "Microsoft Corporation", pipDecimal: 2 },
      { symbol: "AMZN", name: "Amazon.com Inc.", pipDecimal: 2 },
      { symbol: "TSLA", name: "Tesla Inc.", pipDecimal: 2 },
      { symbol: "NVDA", name: "NVIDIA Corporation", pipDecimal: 2 },
    ],
  },
];

const PLAN_DEFAULTS = [
  {
    code: "FREE" as const,
    displayName: "Free",
    description: "Access to free-tier trading signals and essential market context.",
    priceKobo: 0,
    durationDays: 0,
    benefits: ["Free-tier signals", "Essential market context", "7-day signal history"],
    historyDays: 7,
  },
  {
    code: "PRO" as const,
    displayName: "Pro",
    description: "Full access to all Pro signals, advanced charts, and priority notifications.",
    priceKobo: 1500000,
    durationDays: 30,
    benefits: [
      "All Free signals",
      "Exclusive Pro signals",
      "Advanced signal charts",
      "Priority notifications",
      "30-day signal history",
    ],
    historyDays: 30,
  },
] as const;

async function main() {
  console.log("Seeding database...");

  for (const perm of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: perm,
    });
  }
  console.log("Permissions seeded");

  for (const marketData of MARKETS) {
    const { instruments, ...marketInfo } = marketData;
    const market = await prisma.market.upsert({
      where: { code: marketInfo.code },
      update: { name: marketInfo.name, description: marketInfo.description },
      create: marketInfo,
    });

    for (let i = 0; i < instruments.length; i++) {
      const instrument = instruments[i];
      await prisma.instrument.upsert({
        where: {
          marketId_symbol: { marketId: market.id, symbol: instrument.symbol },
        },
        update: {
          name: instrument.name,
          pipDecimal: instrument.pipDecimal,
          sortOrder: i,
        },
        create: {
          marketId: market.id,
          symbol: instrument.symbol,
          name: instrument.name,
          pipDecimal: instrument.pipDecimal,
          sortOrder: i,
        },
      });
    }
    console.log(`${marketData.name} market and instruments seeded`);
  }

  // Create a plan and its first version in the correct order. Existing current
  // versions are preserved because they are immutable purchase snapshots.
  await prisma.$transaction(async (tx) => {
    for (const planDefault of PLAN_DEFAULTS) {
      const plan = await tx.plan.upsert({
        where: { code: planDefault.code },
        update: {},
        create: { code: planDefault.code, isActive: true },
      });

      if (!plan.currentVersionId) {
        const version = await tx.planVersion.create({
          data: {
            planId: plan.id,
            displayName: planDefault.displayName,
            description: planDefault.description,
            priceKobo: planDefault.priceKobo,
            durationDays: planDefault.durationDays,
            benefits: [...planDefault.benefits],
            historyDays: planDefault.historyDays,
            isPublished: true,
            createdBy: "system",
          },
        });

        await tx.plan.update({
          where: { id: plan.id },
          data: { currentVersionId: version.id },
        });
      }
    }
  });
  console.log("Free and Pro plans seeded");

  const defaultSettings = [
    { key: "site_maintenance", value: "false", description: "Put site in maintenance mode" },
    { key: "free_history_days", value: "7", description: "Days of signal history for Free members" },
    { key: "pro_history_days", value: "30", description: "Days of signal history for Pro members" },
    { key: "max_active_signals", value: "50", description: "Maximum concurrent active signals" },
  ];

  for (const setting of defaultSettings) {
    await prisma.platformSetting.upsert({
      where: { key: setting.key },
      update: {},
      create: setting,
    });
  }
  console.log("Platform settings seeded");
  console.log("Database seeded successfully.");
}

main()
  .catch(() => {
    console.error("Seed failed. Check database connectivity and migration status.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
