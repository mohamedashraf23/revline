"use client";

import Link from "next/link";
import { useState } from "react";

import { AuthField } from "@/components/AuthField";
import { authClient } from "@/lib/auth/client";
import { shrinkImage } from "@/lib/shrink-image";

type Account = typeof authClient.$Infer.Session.user;

const FIELDS = [
  "firstName",
  "lastName",
  "phone",
  "birthdate",
  "address",
  "city",
  "country",
] as const;

/** Loads the signed-in account, then hands it to the editor. */
export function ProfileForm() {
  const { data, isPending } = authClient.useSession();

  if (isPending) return <div className="skeleton" style={{ height: 420, marginBottom: 28 }} />;
  if (!data) {
    return (
      <p className="orders__empty">
        <Link href="/signin?next=/account/profile">Sign in</Link> to see and edit your profile.
      </p>
    );
  }
  return <ProfileEditor key={data.user.id} account={data.user} />;
}

function ProfileEditor({ account }: { account: Account }) {
  const [image, setImage] = useState(account.image ?? null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choosePicture(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setSaved(false);
    setError(null);
    try {
      setImage(await shrinkImage(file));
    } catch {
      setError("That file could not be read as a picture.");
    }
    input.value = ""; // so choosing the same file again still counts as a change
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    // Only what changed: an untouched field cannot fail or overwrite anything.
    const changes: Partial<Record<(typeof FIELDS)[number] | "name", string>> & {
      image?: string | null;
    } = {};
    for (const field of FIELDS) {
      const value = String(form.get(field) ?? "").trim();
      if (value !== (account[field] ?? "")) changes[field] = value;
    }
    if (changes.firstName !== undefined || changes.lastName !== undefined) {
      changes.name = `${form.get("firstName")} ${form.get("lastName")}`.trim();
    }
    if (image !== (account.image ?? null)) changes.image = image;

    setError(null);
    if (Object.keys(changes).length > 0) {
      setBusy(true);
      const result = await authClient.updateUser(changes);
      setBusy(false);
      if (result.error) {
        setError(result.error.message ?? "Could not save your profile.");
        return;
      }
    }
    setSaved(true);
  }

  return (
    <form className="auth-card profile" onSubmit={handleSubmit} onChange={() => setSaved(false)}>
      <div className="profile__picture">
        {image ? (
          // A data URL or a Google address, neither of which next/image helps with.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="Your profile picture" referrerPolicy="no-referrer" />
        ) : (
          <span className="profile__initial" aria-hidden>
            {account.name.charAt(0).toUpperCase()}
          </span>
        )}
        <AuthField
          label="Profile picture"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={choosePicture}
        />
        {image && (
          <button
            type="button"
            className="garage__remove"
            onClick={() => {
              setImage(null);
              setSaved(false);
            }}
          >
            Remove picture
          </button>
        )}
      </div>

      <div className="profile__grid">
        <AuthField
          label="First name"
          name="firstName"
          autoComplete="given-name"
          maxLength={60}
          defaultValue={account.firstName ?? ""}
          required
        />
        <AuthField
          label="Last name"
          name="lastName"
          autoComplete="family-name"
          maxLength={60}
          defaultValue={account.lastName ?? ""}
          required
        />
        <AuthField
          label="Email"
          type="email"
          value={account.email}
          hint="Your email address cannot be changed."
          readOnly
        />
        <AuthField
          label="Mobile phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          placeholder="01012345678"
          defaultValue={account.phone ?? ""}
          hint={account.phone ? undefined : "Please add your number."}
          required
        />
        <AuthField
          label="Birthdate (optional)"
          name="birthdate"
          type="date"
          autoComplete="bday"
          min="1900-01-01"
          max={new Date().toISOString().slice(0, 10)}
          defaultValue={account.birthdate ?? ""}
        />
        <AuthField
          label="Address (optional)"
          name="address"
          autoComplete="street-address"
          maxLength={200}
          defaultValue={account.address ?? ""}
        />
        <AuthField
          label="City (optional)"
          name="city"
          autoComplete="address-level2"
          maxLength={80}
          defaultValue={account.city ?? ""}
        />
        <AuthField
          label="Country (optional)"
          name="country"
          autoComplete="country-name"
          maxLength={80}
          defaultValue={account.country ?? ""}
        />
      </div>

      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}
      {saved && <p role="status">Your profile is saved.</p>}

      <button type="submit" className="btn profile__save" disabled={busy}>
        {busy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
