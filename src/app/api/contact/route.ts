import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { sendContactToAdmins } from "@/lib/email/contact";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().max(160).default(""),
  message: z.string().trim().min(5).max(5000),
});

export async function POST(request: Request) {
  const limit = checkRateLimit(`contact:${getClientIp(request)}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many messages. Please try again in a minute." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Check the contact form and try again." }, { status: 400 });
  }

  try {
    const result = await sendContactToAdmins(parsed.data);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "We could not deliver your message right now.";
    console.error("Contact form email delivery failed:", message);
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
