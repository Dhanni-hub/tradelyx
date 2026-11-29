// Tradelyx - one-time Super Admin bootstrap.
// Remove SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD from .env.local after use.

import bcrypt from "bcryptjs";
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

async function main() {
  const configuredEmail = process.env.SUPER_ADMIN_EMAIL?.trim();
  const configuredPassword = process.env.SUPER_ADMIN_PASSWORD;

  if (!configuredEmail || !configuredPassword) {
    throw new Error(
      "SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be set temporarily in the environment"
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail)) {
    throw new Error("SUPER_ADMIN_EMAIL must be a valid email address");
  }

  if (configuredPassword.length < 12) {
    throw new Error("SUPER_ADMIN_PASSWORD must be at least 12 characters");
  }

  const emailNormalized = configuredEmail.toLowerCase();

  // Serialize bootstrap attempts so two concurrent runs cannot create two
  // Super Admin accounts. This lock is transaction-scoped and leaves no data.
  let result: "already-exists" | "created";
  for (let attempt = 1; ; attempt++) {
    try {
      result = await prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(7419281042::bigint)`;

          const existingSuperAdmin = await tx.user.findFirst({
            where: { role: "SUPER_ADMIN" },
            select: { id: true },
          });
          if (existingSuperAdmin) {
            return "already-exists" as const;
          }

          const existingEmail = await tx.user.findUnique({
            where: { emailNormalized },
            select: { id: true },
          });
          if (existingEmail) {
            throw new Error(
              "The requested admin email already belongs to an account; no account was changed"
            );
          }

          const passwordHash = await bcrypt.hash(configuredPassword, 12);
          await tx.user.create({
            data: {
              email: configuredEmail,
              emailNormalized,
              emailVerified: new Date(),
              passwordHash,
              name: "Super Admin",
              role: "SUPER_ADMIN",
              isActive: true,
            },
            select: { id: true },
          });

          return "created" as const;
        },
        { maxWait: 30_000, timeout: 30_000 }
      );
      break;
    } catch (error) {
      if (attempt >= 3 || !isRetryableDatabaseError(error)) throw error;
      console.log(`Database connection not ready; retrying (${attempt}/2)...`);
      await wait(attempt * 2_000);
    }
  }

  if (result === "already-exists") {
    console.log("A Super Admin already exists; no account was changed.");
    return;
  }

  console.log("Super Admin created successfully.");
  console.log(
    "Remove SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD from .env.local now."
  );
}

main()
  .catch((error: unknown) => {
    const errorCode =
      typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "";
    const errorMessage =
      error instanceof Error
        ? error.message.replace(/postgres(?:ql)?:\/\/[^\s'"`]+/gi, "[redacted connection string]")
        : "";
    const detail = [errorCode, errorMessage].filter(Boolean).join(": ") || "Unknown bootstrap error";
    console.error(`Super Admin bootstrap failed: ${detail}`);
    console.error("No credentials were logged.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
