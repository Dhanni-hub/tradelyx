import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/session";
import { getSignalDetail } from "@/lib/signals/queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const signal = await getSignalDetail(id, user.id);

  if (!signal) {
    return NextResponse.json({ error: "Signal not found" }, { status: 404 });
  }

  return NextResponse.json(
    { signal },
    {
      headers: {
        "Cache-Control": "no-store, private",
      },
    }
  );
}
