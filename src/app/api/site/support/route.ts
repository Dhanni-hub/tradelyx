import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/client";

export async function GET() {
  try {
    const setting = await prisma.platformSetting.findUnique({
      where: { key: "SUPPORT_WHATSAPP_NUMBER" },
      select: { value: true },
    });
    const digits = setting?.value.replace(/\D/g, "") ?? "";
    const whatsappUrl = digits.length >= 8 && digits.length <= 15
      ? `https://wa.me/${digits}`
      : null;
    return NextResponse.json({ whatsappUrl }, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ whatsappUrl: null }, { status: 200 });
  }
}
