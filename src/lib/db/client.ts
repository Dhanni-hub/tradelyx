import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured");
  }

  // Keep the pool deliberately small for local hot reloads and serverless
  // instances. Neon’s pooled DATABASE_URL is intended for these queries.
  const adapter = new PrismaPg({
    connectionString,
    // Keep each serverless isolate's footprint small. Neon’s pooled endpoint
    // handles concurrency across isolates; opening five local connections per
    // isolate multiplies quickly during bursts and cold starts.
    max: process.env.NODE_ENV === "production" ? 1 : 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: process.env.NODE_ENV === "production" ? 8_000 : 10_000,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
