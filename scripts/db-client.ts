import dotenv from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Setup scripts run outside Next.js, so load the same local environment file
// without replacing variables explicitly supplied by the shell.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

export function getSetupDatabaseUrl(): string {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required (or DIRECT_URL for setup commands)");
  }
  return connectionString;
}

export function createSetupPrismaClient(): PrismaClient {
  const adapter = new PrismaPg({
    connectionString: getSetupDatabaseUrl(),
    max: 2,
    idleTimeoutMillis: 10_000,
    // Neon can need a few seconds to wake a suspended compute endpoint.
    connectionTimeoutMillis: 30_000,
  });

  return new PrismaClient({ adapter, log: ["error"] });
}
