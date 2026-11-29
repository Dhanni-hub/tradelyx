import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { verifyAndFulfillPayment } from "@/lib/payments/fulfillment";

export async function GET(request: Request) {
  const user = await getApiUser();
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";

  if (!user) {
    return NextResponse.redirect(`${appUrl}/login`);
  }

  const { searchParams } = new URL(request.url);
  const reference =
    searchParams.get("reference") ?? searchParams.get("trxref");

  if (!reference) {
    return NextResponse.redirect(`${appUrl}/subscription?payment=missing`);
  }

  try {
    const result = await verifyAndFulfillPayment(reference, user.id);
    if (result.ok) {
      return NextResponse.redirect(`${appUrl}/subscription?payment=success`);
    }
    return NextResponse.redirect(
      `${appUrl}/subscription?payment=${encodeURIComponent(result.status.toLowerCase())}`
    );
  } catch {
    return NextResponse.redirect(`${appUrl}/subscription?payment=error`);
  }
}
