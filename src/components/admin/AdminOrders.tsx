"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import * as admin from "@/lib/admin-api";
import { money } from "@/lib/api";
import type { OrderStatus } from "@/lib/types";

import { Feedback, PageControls, shortDate, useAction, useLoad } from "./shared";

const FLOW: OrderStatus[] = ["pending", "processing", "shipped", "delivered"];

export function AdminOrders() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(
    useCallback(() => admin.listOrders({ status, page }), [status, page]),
  );
  const action = useAction();

  async function advance(orderId: string, number: number, next: OrderStatus) {
    await action.run(() => admin.setOrderStatus(orderId, next), `Order #${number} is ${next}.`);
    reload();
  }

  return (
    <>
      <div className="admin-head">
        <h1 className="page-title">Orders</h1>
        <label className="admin-row">
          <span className="field-label">Status</span>
          <select
            className="field field--sm"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All</option>
            {FLOW.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <Feedback error={action.error ?? error} done={action.done} />

      {data && (
        <section className="orders">
          {data.results.length === 0 ? (
            <p className="orders__empty">No orders here.</p>
          ) : (
            <div className="admin-scroll">
              <table className="orders__table">
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Date</th>
                    <th scope="col">Ship to</th>
                    <th scope="col">Items</th>
                    <th scope="col">Total</th>
                    <th scope="col">Status</th>
                    <th scope="col">Next step</th>
                  </tr>
                </thead>
                <tbody>
                  {data.results.map((order) => {
                    const next = FLOW[FLOW.indexOf(order.status) + 1];
                    return (
                      <tr key={order.id}>
                        <td>
                          <Link href={`/order/${order.id}`}>#{order.order_number}</Link>
                        </td>
                        <td>{shortDate(order.created_at)}</td>
                        <td>
                          {order.full_name}
                          <div className="muted">
                            {order.address}, {order.city}, {order.state} {order.postal_code}
                          </div>
                        </td>
                        <td>
                          {order.items.map((item) => (
                            <div key={item.product_id}>
                              {item.quantity} × {item.product_name}
                            </div>
                          ))}
                        </td>
                        <td>{money(order.total)}</td>
                        <td>{order.status}</td>
                        <td>
                          {next ? (
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              disabled={action.busy}
                              onClick={() => advance(order.id, order.order_number, next)}
                            >
                              Mark {next}
                            </button>
                          ) : (
                            "Complete"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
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
