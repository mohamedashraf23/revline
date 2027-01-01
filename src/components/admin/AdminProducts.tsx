"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import * as admin from "@/lib/admin-api";
import { money } from "@/lib/api";

import { ProductForm } from "./ProductForm";
import { ConfirmButton, Feedback, PageControls, useAction, useLoad } from "./shared";

function RejectForm({
  busy,
  onReject,
  onCancel,
}: {
  busy: boolean;
  onReject: (reason: string) => void;
  onCancel: () => void;
}) {
  return (
    <form
      className="admin-row"
      onSubmit={(event) => {
        event.preventDefault();
        onReject(String(new FormData(event.currentTarget).get("reason")).trim());
      }}
    >
      <input
        className="field field--sm admin-row__main"
        name="reason"
        aria-label="Reason for rejecting"
        placeholder="Reason, shown to the seller"
        maxLength={1000}
        required
      />
      <button type="submit" className="btn btn--sm admin-danger" disabled={busy}>
        Reject
      </button>
      <button type="button" className="btn btn--ghost btn--sm" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}

export function AdminProducts({ initialStatus }: { initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<admin.ManagedProduct | "new" | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const { data, error, reload } = useLoad(
    useCallback(() => admin.listProducts({ status, search, page }), [status, search, page]),
  );
  const action = useAction();

  async function change(call: () => Promise<unknown>, message: string) {
    if (!(await action.run(call, message))) return;
    setRejecting(null);
    reload();
  }

  if (editing) {
    return (
      <ProductForm
        product={editing === "new" ? undefined : editing}
        onClose={(saved) => {
          setEditing(null);
          if (saved) reload();
        }}
      />
    );
  }

  return (
    <>
      <div className="admin-head">
        <h1 className="page-title">Products</h1>
        <button type="button" className="btn btn--sm" onClick={() => setEditing("new")}>
          Add product
        </button>
      </div>
      <form
        className="admin-row"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(String(new FormData(event.currentTarget).get("search")).trim());
          setPage(1);
        }}
      >
        <input
          className="field field--sm"
          type="search"
          name="search"
          aria-label="Search products"
          placeholder="Name, brand or SKU"
        />
        <button type="submit" className="btn btn--ghost btn--sm">
          Search
        </button>
        <select
          className="field field--sm"
          aria-label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          <option value="pending">Waiting for approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </form>
      <Feedback error={action.error ?? error} done={action.done} />

      {data && (
        <section className="orders">
          {data.results.length === 0 && <p className="orders__empty">No matching products.</p>}
          <ul className="admin-list">
            {data.results.map((product) => (
              <li key={product.id}>
                <div className="admin-row">
                  <span className="admin-row__main">
                    {product.status === "approved" ? (
                      <Link href={`/product/${product.slug}`}>{product.name}</Link>
                    ) : (
                      <strong>{product.name}</strong>
                    )}
                    <div className="muted">
                      {product.sku} · {money(product.price)} · {product.stock_quantity} in stock ·{" "}
                      {product.store_name ?? "Revline"}
                      {product.status !== "approved" && ` · ${product.status}`}
                      {product.featured && " · featured"}
                    </div>
                    {product.rejection_reason && (
                      <div className="muted">Rejected: {product.rejection_reason}</div>
                    )}
                  </span>
                  {product.status !== "approved" && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={action.busy}
                      onClick={() =>
                        change(
                          () => admin.moderateProduct(product.id, "approved"),
                          `${product.name} approved.`,
                        )
                      }
                    >
                      Approve
                    </button>
                  )}
                  {product.status !== "rejected" && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setRejecting(product.id)}
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={action.busy}
                    onClick={() =>
                      change(
                        () => admin.featureProduct(product.id, !product.featured),
                        `${product.name} ${product.featured ? "is no longer" : "is now"} featured.`,
                      )
                    }
                  >
                    {product.featured ? "Unfeature" : "Feature"}
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setEditing(product)}
                  >
                    Edit
                  </button>
                  <ConfirmButton
                    label="Delete"
                    confirmLabel="Yes, delete"
                    disabled={action.busy}
                    onConfirm={() =>
                      change(() => admin.deleteProduct(product.id), `${product.name} deleted.`)
                    }
                  />
                </div>
                {rejecting === product.id && (
                  <RejectForm
                    busy={action.busy}
                    onCancel={() => setRejecting(null)}
                    onReject={(reason) =>
                      change(
                        () => admin.moderateProduct(product.id, "rejected", reason),
                        `${product.name} rejected.`,
                      )
                    }
                  />
                )}
              </li>
            ))}
          </ul>
          <PageControls
            page={data.page}
            pageSize={data.page_size}
            total={data.total}
            onPage={setPage}
          />
        </section>
      )}
    </>
  );
}
