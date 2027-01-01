import Link from "next/link";

import { ResetPasswordForm } from "@/components/ResetPasswordForm";

export const metadata = {
  title: "Choose a new password — Revline",
  // The token is in the URL, so keep it out of Referer headers.
  referrer: "no-referrer" as const,
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <div className="page page--narrow">
      <h1 className="page-title">Choose a new password</h1>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="auth-card">
          <p>This reset link is invalid or has expired.</p>
          <Link href="/forgot-password">Request a new one</Link>
        </div>
      )}
    </div>
  );
}
