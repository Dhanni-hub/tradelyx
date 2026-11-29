// Tradelyx — Environment variable validation
// Called at startup to catch missing config early.

const required = [
  "DATABASE_URL",
  "AUTH_SECRET",
  "APP_URL",
] as const;

const optionalInDev = [
  "PAYSTACK_SECRET_KEY",
  "PAYSTACK_PUBLIC_KEY",
] as const;

export function validateEnv(): void {
  const missing: string[] = [];

  for (const key of required) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }

  if (process.env.NODE_ENV === "production") {
    for (const key of optionalInDev) {
      if (!process.env[key]) {
        missing.push(key);
      }
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.map((k) => `  - ${k}`).join("\n")}\n\nCopy .env.example to .env.local and fill in the values.`
    );
  }
}
