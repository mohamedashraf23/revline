"use client";

import { useState } from "react";

import * as admin from "@/lib/admin-api";

import { Feedback, useAction } from "./shared";

interface Draft {
  title: string;
  body: string;
  link: string | null;
}

export function AdminPromotions() {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [form, setForm] = useState({ title: "", body: "", link: "" });
  const [sentTo, setSentTo] = useState<number | null>(null);
  const action = useAction();

  const field = (name: keyof typeof form) => ({
    name,
    className: "field",
    value: form[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm({ ...form, [name]: event.target.value });
      setDraft(null);
      setSentTo(null);
    },
  });

  async function send(promotion: Draft) {
    const sent = await action.run(async () => {
      setSentTo((await admin.sendPromotion(promotion)).recipients);
    }, "Sent.");
    if (!sent) return;
    setDraft(null);
    setForm({ title: "", body: "", link: "" });
  }

  return (
    <>
      <h1 className="page-title">Promotions</h1>
      <p className="muted">
        Sends an in-app notification to every customer who has signed in. It cannot be recalled.
      </p>
      <Feedback
        error={action.error}
        done={sentTo === null ? null : `Sent to ${sentTo} customer${sentTo === 1 ? "" : "s"}.`}
      />
      <form
        className="orders admin-form"
        onSubmit={(event) => {
          event.preventDefault();
          setDraft({
            title: form.title.trim(),
            body: form.body.trim(),
            link: form.link.trim() || null,
          });
        }}
      >
        <label className="field-group admin-form__wide">
          <span className="field-label">Title</span>
          <input {...field("title")} maxLength={160} required />
        </label>
        <label className="field-group admin-form__wide">
          <span className="field-label">Message</span>
          <textarea {...field("body")} rows={4} maxLength={2000} />
        </label>
        <label className="field-group admin-form__wide">
          <span className="field-label">Link (optional)</span>
          <input
            {...field("link")}
            maxLength={300}
            pattern="/([^\/\\].*)?"
            title="A page on this site, starting with /"
            placeholder="/shop?badge=Sale"
          />
        </label>
        <div className="admin-row admin-form__wide">
          {draft ? (
            <>
              <button
                type="button"
                className="btn btn--sm"
                disabled={action.busy}
                onClick={() => send(draft)}
              >
                Yes, send to everyone
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setDraft(null)}
              >
                Cancel
              </button>
            </>
          ) : (
            <button type="submit" className="btn btn--sm">
              Send promotion
            </button>
          )}
        </div>
      </form>
    </>
  );
}
