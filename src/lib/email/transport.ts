import nodemailer from "nodemailer";

/** Build the shared Nodemailer transport used by outbound application email. */
export function createEmailTransport(configurationErrorMessage = "Email delivery is not configured.") {
  const host = process.env.EMAIL_SERVER_HOST;
  const port = Number(process.env.EMAIL_SERVER_PORT ?? "587");
  const from = process.env.EMAIL_FROM;
  const user = process.env.EMAIL_SERVER_USER;
  const password = process.env.EMAIL_SERVER_PASSWORD;

  if (!host || !from || !user || !password || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(configurationErrorMessage);
  }

  return {
    from,
    transport: nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
    }),
  };
}
