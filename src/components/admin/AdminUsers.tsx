"use client";

import { useCallback, useState } from "react";

import { useAuth } from "@/components/AuthProvider";
import { authClient } from "@/lib/auth/client";

import { ConfirmButton, Feedback, PageControls, shortDate, useAction, useLoad } from "./shared";

const PAGE_SIZE = 20;

/** Better Auth reports failures as a value; the helpers here want an exception. */
async function unwrap<T>(
  call: Promise<{ data: T | null; error: { message?: string } | null }>,
): Promise<T> {
  const { data, error } = await call;
  if (error || data === null) throw new Error(error?.message ?? "Something went wrong");
  return data;
}

export function AdminUsers() {
  const { user: me } = useAuth();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(
    useCallback(
      () =>
        unwrap(
          authClient.admin.listUsers({
            query: {
              limit: PAGE_SIZE,
              offset: (page - 1) * PAGE_SIZE,
              sortBy: "createdAt",
              sortDirection: "desc",
              ...(search && {
                searchField: "email",
                searchOperator: "contains",
                searchValue: search,
              }),
            },
          }),
        ),
      [page, search],
    ),
  );
  const action = useAction();

  async function change(call: () => Promise<unknown>, message: string) {
    if (await action.run(call, message)) reload();
  }

  return (
    <>
      <div className="admin-head">
        <h1 className="page-title">Customers</h1>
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
            aria-label="Search by email"
            placeholder="Search by email"
          />
          <button type="submit" className="btn btn--ghost btn--sm">
            Search
          </button>
        </form>
      </div>
      <p className="muted">
        Blocking signs someone out everywhere. Role changes and blocks reach the shop’s API within
        five minutes.
      </p>
      <Feedback error={action.error ?? error} done={action.done} />

      {data && (
        <section className="orders">
          {data.users.length === 0 && <p className="orders__empty">No matching accounts.</p>}
          <ul className="admin-list">
            {data.users.map((user) => {
              const isAdmin = user.role === "admin";
              return (
                <li key={user.id} className="admin-row">
                  <span className="admin-row__main">
                    <strong>{user.name}</strong> {user.email}
                    <div className="muted">
                      {isAdmin ? "Admin" : "Customer"} · joined {shortDate(user.createdAt)}
                      {!user.emailVerified && " · not activated"}
                      {user.banned && " · blocked"}
                    </div>
                  </span>
                  {user.id === me?.id ? (
                    <span className="muted">You</span>
                  ) : (
                    <>
                      <ConfirmButton
                        label={isAdmin ? "Remove admin" : "Make admin"}
                        confirmLabel={isAdmin ? "Yes, remove admin" : "Yes, make admin"}
                        disabled={action.busy}
                        onConfirm={() =>
                          change(
                            () =>
                              unwrap(
                                authClient.admin.setRole({
                                  userId: user.id,
                                  role: isAdmin ? "user" : "admin",
                                }),
                              ),
                            `${user.email} is now ${isAdmin ? "a customer" : "an admin"}.`,
                          )
                        }
                      />
                      {user.banned ? (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          disabled={action.busy}
                          onClick={() =>
                            change(
                              () => unwrap(authClient.admin.unbanUser({ userId: user.id })),
                              `${user.email} unblocked.`,
                            )
                          }
                        >
                          Unblock
                        </button>
                      ) : (
                        <ConfirmButton
                          label="Block"
                          confirmLabel="Yes, block"
                          disabled={action.busy}
                          onConfirm={() =>
                            change(
                              () => unwrap(authClient.admin.banUser({ userId: user.id })),
                              `${user.email} blocked.`,
                            )
                          }
                        />
                      )}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
          <PageControls page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} />
        </section>
      )}
    </>
  );
}
