import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getApiUser } from "@/lib/auth/session";
import { audit } from "@/lib/audit/log";
import { getClientIp } from "@/lib/auth/rate-limit";

const settingSchema = z.object({
  key: z.string().trim().min(1).max(80),
  value: z.string().max(5000),
});

export async function POST(request: Request) {
  const actor = await getApiUser();
  if (!actor || actor.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = settingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid setting payload" }, { status: 400 });
  }

  if (parsed.data.key === "SUPPORT_WHATSAPP_NUMBER") {
    const digits = parsed.data.value.replace(/\D/g, "");
    if (parsed.data.value.trim() && (digits.length < 8 || digits.length > 15)) {
      return NextResponse.json(
        { error: "Enter a WhatsApp number with country code, using 8 to 15 digits." },
        { status: 400 }
      );
    }
  }

  const setting = await prisma.platformSetting.upsert({
    where: { key: parsed.data.key },
    update: { value: parsed.data.value, updatedBy: actor.id },
    create: {
      key: parsed.data.key,
      value: parsed.data.value,
      updatedBy: actor.id,
    },
  });

  await audit({
    actorId: actor.id,
    action: "SETTING_CHANGED",
    entityType: "PlatformSetting",
    entityId: setting.id,
    metadata: { key: parsed.data.key, value: parsed.data.value },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ setting });
}
