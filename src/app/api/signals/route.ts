import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { getSignalsForUser } from "@/lib/signals/queries";

export async function GET(request: Request) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const market = searchParams.get("market") ?? undefined;
  const status = searchParams.get("status") ?? "ACTIVE";
  const limit = Math.min(Number(searchParams.get("limit") ?? 20), 50);
  const offset = Math.max(Number(searchParams.get("offset") ?? 0), 0);

  const signals = await getSignalsForUser({
    userId: user.id,
    market,
    status,
    limit,
    offset,
  });

  return NextResponse.json(
    { signals },
    {
      headers: {
        "Cache-Control": "no-store, private",
      },
    }
  );
}
