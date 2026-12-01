import { notFound, redirect } from "next/navigation";

export default async function ReferralRedirect({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[a-zA-Z0-9_-]{4,40}$/.test(code)) notFound();
  redirect(`/register?ref=${encodeURIComponent(code)}`);
}
