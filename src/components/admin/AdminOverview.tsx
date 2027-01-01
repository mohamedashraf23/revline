"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import * as admin from "@/lib/admin-api";
import { money } from "@/lib/api";

import { Feedback, useLoad } from "./shared";

function SalesTable({
  title,
  rows,
}: {
  title: string;
  rows: { key: string; label: string; units: number; revenue: number }[];
}) {
  return (
    <section className="orders">
      <h2 className="h2 h2--rail">{title}</h2>
      {rows.length === 0 ? (
        <p className="orders__empty">No sales in this period.</p>
      ) : (
        <div className="admin-scroll">
          <table className="orders__table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Units</th>
                <th scope="col">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key}>
                  <td>{row.label}</td>
                  <td>{row.units}</td>
                  <td>{money(row.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function AdminOverview() {
  const [days, setDays] = useState(30);
  const sales = useLoad(useCallback(() => admin.getSales(days), [days]));
  const pending = useLoad(useCallback(() => admin.listProducts({ status: "pending" }), []));
  const data = sales.data;

  return (
    <>
      <div className="admin-head">
        <h1 className="page-title">Overview</h1>
        <label className="admin-row">
          <span className="field-label">Period</span>
          <select
            className="field field--sm"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 365 days</option>
          </select>
        </label>
      </div>
      <Feedback error={sales.error ?? pending.error} />

      {!!pending.data?.total && (
        <p>
          <Link href="/admin/products?status=pending">
            {pending.data.total} product{pending.data.total === 1 ? "" : "s"} waiting for approval →
          </Link>
        </p>
      )}

      {data ? (
        <>
          <section className="orders">
            <h2 className="h2 h2--rail">Sales</h2>
            <dl className="spec-list">
              <dt>Revenue, before shipping and tax</dt>
              <dd>{money(data.revenue)}</dd>
              <dt>Orders</dt>
              <dd>{data.order_count}</dd>
              <dt>Units sold</dt>
              <dd>{data.units_sold}</dd>
              <dt>Order lines still to deliver</dt>
              <dd>
                {(data.by_status.pending ?? 0) +
                  (data.by_status.processing ?? 0) +
                  (data.by_status.shipped ?? 0)}
              </dd>
            </dl>
          </section>
          <SalesTable
            title="Top products"
            rows={data.top_products.map((row) => ({
              key: row.product_id,
              label: row.name,
              units: row.units_sold,
              revenue: row.revenue,
            }))}
          />
          <SalesTable
            title="By category"
            rows={data.by_category.map((row) => ({
              key: row.category,
              label: row.category,
              units: row.units_sold,
              revenue: row.revenue,
            }))}
          />
          <SalesTable
            title="By day"
            rows={data.by_day.map((row) => ({
              key: row.date,
              label: row.date,
              units: row.units_sold,
              revenue: row.revenue,
            }))}
          />
        </>
      ) : (
        !sales.error && <p className="muted">Loading…</p>
      )}
    </>
  );
}
