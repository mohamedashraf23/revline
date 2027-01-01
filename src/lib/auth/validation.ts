/** Server-side rules for the profile fields accepted at sign-up and on edit. */

const EGYPT_MOBILE = /^(?:\+20|0020|0)1[0125]\d{8}$/;
const INTERNATIONAL = /^\+[1-9]\d{7,14}$/;
const INLINE_IMAGE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const MAX_INLINE_IMAGE_CHARS = 150_000;

const TEXT_LIMITS = { firstName: 60, lastName: 60, address: 200, city: 80, country: 80 } as const;
const REQUIRED_AT_SIGN_UP = ["firstName", "lastName", "phone"] as const;

type Body = Record<string, unknown>;

function isValidPhone(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const compact = value.replace(/[\s()-]/g, "");
  return EGYPT_MOBILE.test(compact) || INTERNATIONAL.test(compact);
}

function isValidImage(value: unknown): boolean {
  if (typeof value !== "string") return false;
  if (value.startsWith("https://")) return value.length <= 2000;
  return value.length <= MAX_INLINE_IMAGE_CHARS && INLINE_IMAGE.test(value);
}

function isValidBirthdate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(value) &&
    date.getUTCFullYear() >= 1900 &&
    date.getTime() < Date.now()
  );
}

/** Returns the first problem, or null. Empty strings clear optional fields. */
export function profileError(body: Body, options: { signUp: boolean }): string | null {
  for (const field of REQUIRED_AT_SIGN_UP) {
    const value = body[field];
    if (value === undefined && !options.signUp) continue;
    if (typeof value !== "string" || !value.trim()) return `${field} is required`;
  }
  for (const [field, limit] of Object.entries(TEXT_LIMITS)) {
    const value = body[field];
    if (value === undefined || value === null) continue;
    if (typeof value !== "string" || value.length > limit) {
      return `${field} must be at most ${limit} characters`;
    }
  }
  if (body.phone !== undefined && !isValidPhone(body.phone)) return "Enter a valid mobile number";
  if (body.birthdate && !isValidBirthdate(body.birthdate)) return "Enter a valid birthdate";
  if (body.image && !isValidImage(body.image)) {
    return "Profile picture must be a small PNG, JPEG or WebP image";
  }
  return null;
}
