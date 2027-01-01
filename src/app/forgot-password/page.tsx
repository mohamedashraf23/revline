"use client";

import { useState } from "react";

import { AuthField } from "@/components/AuthField";
import { authClient } from "@/lib/auth/client";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setBusy(true);
    setError(null);
    const result = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setBusy(false);
    if (result.error) setError(result.error.message ?? "Could not send the link.");
    else setSent(true);
  }

  return (
    <div className="page page--narrow">
      <h1 className="page-title">Reset your password</h1>
      {sent ? (
        <div className="auth-card" role="status">
          If that address has an account, a reset link is on its way. It expires in one hour.
        </div>
      ) : (
        <form className="auth-card" onSubmit={handleSubmit}>
          <AuthField label="Email" name="email" type="email" autoComplete="email" required />
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <button type="submit" className="btn btn--block" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
    </div>
  );
}
