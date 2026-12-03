import { SITE_ORIGIN } from "@/lib/seo/site";
import { createEmailTransport } from "@/lib/email/transport";

export interface PasswordResetEmailInput {
  to: string;
  displayName: string | null;
  resetUrl: string;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export function buildPasswordResetUrl(token: string) {
  const origin = process.env.NODE_ENV === "production"
    ? SITE_ORIGIN
    : (process.env.APP_URL?.trim().replace(/\/$/, "") || SITE_ORIGIN);
  const url = new URL("/reset-password", origin);
  url.searchParams.set("token", token);
  return url.toString();
}

export async function sendPasswordResetEmail(input: PasswordResetEmailInput) {
  const { from, transport } = createEmailTransport("Password reset email is not configured.");
  const greeting = input.displayName?.trim()
    ? `Hi ${input.displayName.trim()},`
    : "Hello,";
  const safeGreeting = escapeHtml(greeting);
  const safeUrl = escapeHtml(input.resetUrl);

  const text = [
    greeting,
    "",
    "We received a request to reset your TRADElyx password.",
    "Use the link below to choose a new password. This link expires in one hour.",
    "",
    input.resetUrl,
    "",
    "If you did not request a password reset, ignore this email. Your password will not change.",
    "",
    "TRADElyx — Trading Intelligence & Signals",
  ].join("\n");

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#090a0c;color:#f4f6fa;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#090a0c;padding:32px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#111216;border:1px solid #292b30;border-radius:18px;overflow:hidden;">
          <tr><td style="padding:24px 28px;border-bottom:1px solid #292b30;">
            <div style="font-size:18px;font-weight:700;letter-spacing:.04em;color:#f4f6fa;">TRADE<span style="color:#d6b46a;">lyx</span></div>
            <div style="margin-top:5px;font-size:12px;color:#aab6c7;">Trading Intelligence &amp; Signals</div>
          </td></tr>
          <tr><td style="padding:30px 28px 28px;">
            <p style="margin:0 0 16px;font-size:16px;line-height:1.5;">${safeGreeting}</p>
            <h1 style="margin:0 0 12px;font-size:23px;line-height:1.3;color:#f4f6fa;">Reset your password</h1>
            <p style="margin:0 0 22px;font-size:15px;line-height:1.7;color:#b9c1cd;">We received a request to reset your TRADElyx password. Choose a new password using the button below. This link expires in one hour.</p>
            <p style="margin:0 0 24px;"><a href="${safeUrl}" style="display:inline-block;padding:13px 20px;border-radius:11px;background:#d6b46a;color:#111216;text-decoration:none;font-size:14px;font-weight:700;">Choose a new password</a></p>
            <p style="margin:0 0 14px;font-size:12px;line-height:1.7;color:#929ba7;">If the button does not work, copy and paste this link into your browser:<br><a href="${safeUrl}" style="color:#d6b46a;word-break:break-all;">${safeUrl}</a></p>
            <p style="margin:20px 0 0;padding-top:18px;border-top:1px solid #292b30;font-size:12px;line-height:1.7;color:#929ba7;">If you did not request a password reset, ignore this email. Your password will not change.</p>
          </td></tr>
        </table>
        <p style="margin:16px 0 0;font-size:11px;color:#707985;">TRADElyx · Educational market analysis</p>
      </td></tr>
    </table>
  </body>
</html>`;

  try {
    await transport.sendMail({
      from,
      to: input.to,
      subject: "Reset your TRADElyx password",
      text,
      html,
    });
  } finally {
    transport.close();
  }
}
