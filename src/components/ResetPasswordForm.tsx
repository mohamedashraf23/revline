"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthField } from "@/components/AuthField";
import { authClient } from "@/lib/auth/client";

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("password"));
    if (newPassword !== form.get("confirmPassword")) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await authClient.resetPassword({ newPassword, token });
    setBusy(false);
    if (result.error) setError(result.error.message ?? "Could not reset the password.");
    else setDone(true);
  }

  if (done) {
    return (
      <div className="auth-card" role="status">
        <p>Your password has been changed.</p>
        <Link href="/signin">Sign in</Link>
      </div>
    );
  }

  return (
    <form className="auth-card" onSubmit={handleSubmit}>
      <AuthField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={10}
        hint="At least 10 characters."
        required
      />
      <AuthField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
      />
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      <button type="submit" className="btn btn--block" disabled={busy}>
        {busy ? "Saving…" : "Change password"}
      </button>
    </form>
  );
}
