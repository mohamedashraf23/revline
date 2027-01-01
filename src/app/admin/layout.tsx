import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { AdminGate, AdminNav } from "@/components/admin/AdminNav";
import { auth } from "@/lib/auth/server";

import "./admin.css";

export const metadata = { title: "Admin — Revline", robots: { index: false } };

/**
 * Keeps the panel out of sight of everyone else. The real protection is on the
 * data: the Python API and Better Auth both check for the admin role on every
 * request.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/signin?next=/admin");
  if (session.user.role !== "admin") notFound();

  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/">Home</Link> / Admin
      </div>
      <AdminNav />
      <AdminGate>{children}</AdminGate>
    </div>
  );
}
