import { createSetupPrismaClient } from "./db-client";

const prisma = createSetupPrismaClient();

function isRetryableDatabaseError(error: unknown): boolean {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "";
  const message = error instanceof Error ? error.message : String(error);
  return (
    ["P1001", "P1008", "P1017", "P2028"].includes(code) ||
    /connection (terminated|timeout|timed out|closed)/i.test(message)
  );
}

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

async function readDatabaseState() {
  const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name
  `;

  const tableNames = tables.map((table) => table.table_name);
  const hasMigrationTable = tableNames.includes("_prisma_migrations");
  let migrationCount = 0;

  if (hasMigrationTable) {
    const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count FROM "_prisma_migrations"
    `;
    migrationCount = Number(rows[0]?.count ?? 0);
  }

  return { tableNames, migrationCount };
}

async function main() {
  for (let attempt = 1; ; attempt++) {
    try {
      const { tableNames, migrationCount } = await readDatabaseState();
      console.log("Database connectivity verified.");
      console.log(`Public tables detected: ${tableNames.length}`);
      if (tableNames.length > 0) {
        console.log(`Tables: ${tableNames.join(", ")}`);
      }
      console.log(`Prisma migrations recorded: ${migrationCount}`);
      return;
    } catch (error) {
      if (attempt >= 3 || !isRetryableDatabaseError(error)) throw error;
      console.log(`Database connection not ready; retrying (${attempt}/2)...`);
      await wait(attempt * 2_000);
    }
  }
}

main()
  .catch((error: unknown) => {
    const detail =
      error instanceof Error
        ? error.message.replace(/postgres(?:ql)?:\/\/[^\s'"`]+/gi, "[redacted connection string]")
        : "Unknown database error";
    console.error(`Database connectivity check failed: ${detail}`);
    console.error("Verify DATABASE_URL/DIRECT_URL and Neon network access.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
