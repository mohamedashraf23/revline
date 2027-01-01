"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/components/AuthProvider";

const SECTIONS = [
  ["/admin", "Overview"],
  ["/admin/products", "Products"],
  ["/admin/orders", "Orders"],
  ["/admin/catalog", "Categories & tags"],
  ["/admin/sellers", "Stores"],
  ["/admin/users", "Customers"],
  ["/admin/promotions", "Promotions"],
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin">
      {SECTIONS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          className="admin-nav__link"
          aria-current={pathname === href ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/**
 * Holds the sections back until the browser knows who is signed in, because
 * API calls made before then would carry no token.
 */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (user?.role === "admin") return children;
  if (loading) return <p className="muted">Loading…</p>;
  return (
    <p>
      <Link href="/signin?next=/admin">Sign in</Link> as an admin to continue.
    </p>
  );
}
