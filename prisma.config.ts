import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

// Prisma CLI does not load Next.js's .env.local automatically. Load it first
// while preserving any variables explicitly supplied by the shell.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Prisma CLI operations should use Neon’s direct endpoint when supplied;
    // the application client always uses DATABASE_URL (the pooled endpoint).
    url: process.env["DIRECT_URL"] ?? process.env["DATABASE_URL"],
  },
});
