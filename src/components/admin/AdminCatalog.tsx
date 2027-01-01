"use client";

import { useState } from "react";

import * as admin from "@/lib/admin-api";
import { getCategories } from "@/lib/api";
import type { Category, CategoryShape } from "@/lib/types";

import { ConfirmButton, Feedback, useAction, useLoad } from "./shared";

function CategoryForm({
  category,
  onDone,
}: {
  category?: Category;
  onDone: (saved: boolean) => void;
}) {
  const action = useAction();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const input = {
      name: String(data.get("name")).trim(),
      shape: data.get("shape") as CategoryShape,
      blurb: String(data.get("blurb")).trim(),
      featured: data.get("featured") === "on",
    };
    const saved = await action.run(
      () => (category ? admin.updateCategory(category.id, input) : admin.createCategory(input)),
      "Saved.",
    );
    if (!saved) return;
    if (!category) form.reset();
    onDone(true);
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <Feedback error={action.error} />
      <label className="field-group">
        <span className="field-label">Name</span>
        <input className="field" name="name" defaultValue={category?.name} maxLength={64} required />
      </label>
      <label className="field-group">
        <span className="field-label">Icon shape</span>
        <select className="field" name="shape" defaultValue={category?.shape}>
          <option>circle</option>
          <option>diamond</option>
          <option>square</option>
        </select>
      </label>
      <label className="field-group admin-form__wide">
        <span className="field-label">Description</span>
        <input className="field" name="blurb" defaultValue={category?.blurb} maxLength={500} />
      </label>
      <label className="admin-row">
        <input type="checkbox" name="featured" defaultChecked={category?.featured} /> Featured
      </label>
      <div className="admin-row admin-form__wide">
        <button type="submit" className="btn btn--sm" disabled={action.busy}>
          {category ? "Save category" : "Add category"}
        </button>
        {category && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => onDone(false)}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Categories() {
  const { data, error, reload } = useLoad(getCategories);
  const [editing, setEditing] = useState<string | null>(null);
  const action = useAction();

  return (
    <section className="orders">
      <h2 className="h2 h2--rail">Categories</h2>
      <Feedback error={action.error ?? error} done={action.done} />
      <CategoryForm onDone={reload} />
      <ul className="admin-list">
        {data?.map((category) => (
          <li key={category.id}>
            {editing === category.id ? (
              <CategoryForm
                category={category}
                onDone={(saved) => {
                  setEditing(null);
                  if (saved) reload();
                }}
              />
            ) : (
              <div className="admin-row">
                <span className="admin-row__main">
                  <strong>{category.name}</strong>{" "}
                  <span className="muted">
                    {category.product_count} products{category.featured && " · featured"}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setEditing(category.id)}
                >
                  Edit
                </button>
                <ConfirmButton
                  label="Delete"
                  confirmLabel={`Delete ${category.name}`}
                  disabled={action.busy}
                  onConfirm={async () => {
                    const name = category.name;
                    if (await action.run(() => admin.deleteCategory(category.id), `${name} deleted.`))
                      reload();
                  }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tags() {
  const { data, error, reload } = useLoad(admin.listTags);
  const action = useAction();

  async function submit(event: React.FormEvent<HTMLFormElement>, tag?: admin.Tag) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name")).trim();
    const saved = await action.run(
      () => (tag ? admin.renameTag(tag.id, name) : admin.createTag(name)),
      `${name} saved.`,
    );
    if (!saved) return;
    if (!tag) form.reset();
    reload();
  }

  return (
    <section className="orders">
      <h2 className="h2 h2--rail">Tags</h2>
      <Feedback error={action.error ?? error} done={action.done} />
      <form className="admin-row" onSubmit={(event) => submit(event)}>
        <input
          className="field field--sm"
          name="name"
          aria-label="New tag"
          placeholder="New tag"
          maxLength={60}
          required
        />
        <button type="submit" className="btn btn--sm" disabled={action.busy}>
          Add tag
        </button>
      </form>
      <ul className="admin-list">
        {data?.map((tag) => (
          <li key={tag.id}>
            <form className="admin-row" onSubmit={(event) => submit(event, tag)}>
              <input
                className="field field--sm"
                name="name"
                aria-label={`Rename ${tag.name}`}
                defaultValue={tag.name}
                maxLength={60}
                required
              />
              <span className="admin-row__main muted">{tag.product_count} products</span>
              <button type="submit" className="btn btn--ghost btn--sm" disabled={action.busy}>
                Rename
              </button>
              <ConfirmButton
                label="Delete"
                confirmLabel={`Delete ${tag.name}`}
                disabled={action.busy}
                onConfirm={async () => {
                  if (await action.run(() => admin.deleteTag(tag.id), `${tag.name} deleted.`))
                    reload();
                }}
              />
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AdminCatalog() {
  return (
    <>
      <h1 className="page-title">Categories &amp; tags</h1>
      <Categories />
      <Tags />
    </>
  );
}
