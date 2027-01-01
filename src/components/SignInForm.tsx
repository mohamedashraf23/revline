"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AuthField } from "@/components/AuthField";
import { useAuth } from "@/components/AuthProvider";
import { GoogleIcon } from "@/components/icons";
import { shrinkImage } from "@/lib/shrink-image";

/** Only same-site paths, so ?next= cannot send someone to another origin. */
function safeNext(value: string | null): string {
  return value && /^\/(?![/\\])/.test(value) ? value : "/account";
}

/** Google and the activation link both come back here with ?error=. */
function returnedError(params: URLSearchParams): string | null {
  const code = params.get("error");
  if (!code) return null;
  if (params.get("via") !== "google") {
    return "That activation link is invalid or has expired. Sign in to get a new one.";
  }
  if (code === "access_denied") return "Google sign-in was cancelled.";
  if (code === "account_not_linked") {
    return "This email already has an account that is not activated. Sign in with its password to get a new activation link.";
  }
  return "Google sign-in did not work. Please try again.";
}

/**
 * Sign in / create account on one page.
 *
 * Signing in changes the current user, and CartProvider reacts by merging the
 * guest cart and its vehicles into the account.
 *
 * Split out of the route because useSearchParams() forces a client bailout,
 * which Next requires a Suspense boundary for — see app/signin/page.tsx.
 */
export function SignInForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, signIn, signUp, signInWithGoogle } = useAuth();

  const [mode, setMode] = useState<"signin" | "signup">(
    params.get("mode") === "signup" ? "signup" : "signin",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(() => returnedError(params));
  const [sentTo, setSentTo] = useState<string | null>(null);

  const next = safeNext(params.get("next"));
  const activated = params.has("verified") && !params.has("error");

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const email = text("email");
    const password = String(form.get("password") ?? "");

    if (mode === "signup" && password !== form.get("confirmPassword")) {
      setError("The passwords do not match.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") {
        await signIn(email, password);
      } else {
        const picture = form.get("picture");
        await signUp({
          firstName: text("firstName"),
          lastName: text("lastName"),
          email,
          phone: text("phone"),
          password,
          image:
            picture instanceof File && picture.size > 0 ? await shrinkImage(picture) : undefined,
        });
        setSentTo(email);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign you in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle(next); // stays busy: the browser is leaving the page
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach Google.");
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="page page--narrow">
        <h1 className="page-title">Check your email</h1>
        <div className="auth-card">
          <p>
            We sent an activation link to <strong>{sentTo}</strong>. It expires in 24 hours.
          </p>
          <button
            type="button"
            className="auth-card__switch"
            onClick={() => {
              setSentTo(null);
              setMode("signin");
            }}
          >
            Back to sign in
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page page--narrow">
      <div className="crumbs">
        <Link href="/">Home</Link> / {mode === "signin" ? "Sign in" : "Create account"}
      </div>
      <h1 className="page-title">{mode === "signin" ? "Sign in" : "Create an account"}</h1>

      <form className="auth-card" onSubmit={handleSubmit}>
        {activated && mode === "signin" && (
          <p role="status">Your account is active. Sign in to continue.</p>
        )}

        {googleEnabled && (
          <>
            <button
              type="button"
              className="btn btn--ghost btn--block btn--google"
              disabled={busy}
              onClick={handleGoogle}
            >
              <GoogleIcon size={18} />
              {mode === "signin" ? "Sign in with Google" : "Sign up with Google"}
            </button>
            <div className="auth-card__or">or use your email</div>
          </>
        )}

        {mode === "signup" && (
          <>
            <AuthField label="First name" name="firstName" autoComplete="given-name" required />
            <AuthField label="Last name" name="lastName" autoComplete="family-name" required />
          </>
        )}

        <AuthField label="Email" name="email" type="email" autoComplete="email" required />

        {mode === "signup" && (
          <AuthField
            label="Mobile phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="01012345678"
            required
          />
        )}

        <AuthField
          label="Password"
          name="password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          minLength={mode === "signup" ? 10 : undefined}
          hint={mode === "signup" ? "At least 10 characters." : undefined}
          required
        />

        {mode === "signup" && (
          <>
            <AuthField
              label="Confirm password"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
            />
            <AuthField
              label="Profile picture (optional)"
              name="picture"
              type="file"
              accept="image/png,image/jpeg,image/webp"
            />
          </>
        )}

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" className="btn btn--block" disabled={busy}>
          {busy ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}
        </button>

        {mode === "signin" && <Link href="/forgot-password">Forgot your password?</Link>}

        <button
          type="button"
          className="auth-card__switch"
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setError(null);
          }}
        >
          {mode === "signin" ? "No account yet? Create one" : "Already have an account? Sign in"}
        </button>
      </form>
    </div>
  );
}
