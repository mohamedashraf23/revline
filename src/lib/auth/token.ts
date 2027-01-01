/**
 * The bearer token for the Python API.
 *
 * The session itself is an httpOnly cookie that scripts cannot read. This
 * exchanges it for a five-minute JWT and keeps that in memory only.
 */
const EXPIRY_MARGIN_MS = 30_000;

let owner: string | null = null;
let cached: { token: string; expiresAt: number } | null = null;
let pending: Promise<string | null> | null = null;

/** Drops the held token whenever the signed-in account changes. */
export function setTokenOwner(userId: string | null) {
  if (owner === userId) return;
  owner = userId;
  cached = null;
  pending = null;
}

function expiryOf(token: string): number {
  const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(atob(payload)).exp * 1000;
}

async function fetchToken(): Promise<string | null> {
  const response = await fetch("/api/auth/token", { cache: "no-store" });
  if (!response.ok) return null;
  const { token } = (await response.json()) as { token: string };
  cached = { token, expiresAt: expiryOf(token) };
  return token;
}

export async function getAccessToken(): Promise<string | null> {
  if (!owner) return null;
  if (cached && cached.expiresAt - EXPIRY_MARGIN_MS > Date.now()) return cached.token;
  // Concurrent callers share one exchange.
  const current = (pending ??= fetchToken());
  try {
    return await current;
  } finally {
    if (pending === current) pending = null;
  }
}
