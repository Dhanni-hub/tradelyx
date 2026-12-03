import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const params = await searchParams;
  const candidate = params.token;
  const token = typeof candidate === "string" && /^[a-f\d]{64}$/i.test(candidate)
    ? candidate
    : null;

  return <ResetPasswordForm token={token} />;
}
