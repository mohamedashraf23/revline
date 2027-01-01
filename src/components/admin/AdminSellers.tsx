"use client";

import * as admin from "@/lib/admin-api";

import { Feedback, shortDate, useAction, useLoad } from "./shared";

export function AdminSellers() {
  const { data, error, reload } = useLoad(admin.listSellers);
  const action = useAction();

  async function toggle(seller: admin.Seller) {
    const saved = await action.run(
      () => admin.suspendSeller(seller.user_id, !seller.suspended),
      `${seller.store_name} ${seller.suspended ? "reinstated" : "suspended"}.`,
    );
    if (saved) reload();
  }

  return (
    <>
      <h1 className="page-title">Stores</h1>
      <p className="muted">Suspending a store takes its products out of the shop.</p>
      <Feedback error={action.error ?? error} done={action.done} />
      {data && (
        <section className="orders">
          {data.length === 0 ? (
            <p className="orders__empty">No one has opened a store yet.</p>
          ) : (
            <ul className="admin-list">
              {data.map((seller) => (
                <li key={seller.user_id} className="admin-row">
                  <span className="admin-row__main">
                    <strong>{seller.store_name}</strong>{" "}
                    <span className="muted">
                      since {shortDate(seller.created_at)}
                      {seller.suspended && " · suspended"}
                    </span>
                    {seller.description && <div>{seller.description}</div>}
                  </span>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    disabled={action.busy}
                    onClick={() => toggle(seller)}
                  >
                    {seller.suspended ? "Reinstate" : "Suspend"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
