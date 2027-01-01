"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

import { authClient } from "@/lib/auth/client";
import { setTokenOwner } from "@/lib/auth/token";
import type { User } from "@/lib/types";

export interface SignUpDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  /** Optional picture, already shrunk to a small data URL. */
  image?: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /** Creates the account. It cannot sign in until the emailed link is opened. */
  signUp: (details: SignUpDetails) => Promise<void>;
  /** Leaves for Google, which signs in or creates the account, then returns. */
  signInWithGoogle: (next: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Better Auth reports failures as a value; the forms want an exception. */
function unwrap({ error }: { error: { message?: string } | null }) {
  if (error) throw new Error(error.message ?? "Something went wrong");
}

/** Exposes the Better Auth session in the shape the storefront uses. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();
  const account = data?.user;

  const user = useMemo<User | null>(
    () =>
      account
        ? {
            id: account.id,
            email: account.email,
            full_name: account.name,
            role: account.role ?? "user",
            image: account.image ?? null,
          }
        : null,
    [account],
  );

  // During render, not in an effect: child effects run first, and CartProvider
  // calls the API as soon as it sees a user. Repeat calls are no-ops.
  if (typeof window !== "undefined") setTokenOwner(user?.id ?? null);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await authClient.signIn.email({ email, password });
    if (result.error?.code === "EMAIL_NOT_VERIFIED") {
      throw new Error("Activate your account first. We just emailed you a new link.");
    }
    unwrap(result);
  }, []);

  const signUp = useCallback(async (details: SignUpDetails) => {
    unwrap(
      await authClient.signUp.email({
        ...details,
        name: `${details.firstName} ${details.lastName}`,
      }),
    );
  }, []);

  const signInWithGoogle = useCallback(async (next: string) => {
    unwrap(
      await authClient.signIn.social({
        provider: "google",
        callbackURL: next,
        errorCallbackURL: `/signin?via=google&next=${encodeURIComponent(next)}`,
      }),
    );
  }, []);

  const signOut = useCallback(async () => {
    unwrap(await authClient.signOut());
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading: isPending, signIn, signUp, signInWithGoogle, signOut }),
    [user, isPending, signIn, signUp, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
