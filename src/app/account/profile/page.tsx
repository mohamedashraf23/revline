import Link from "next/link";

import { AccountOrders } from "@/components/AccountOrders";
import { ProfileForm } from "@/components/ProfileForm";

export const metadata = {
  title: "My profile — Revline",
  description: "Your details and order history.",
};

export default function ProfilePage() {
  return (
    <div className="page">
      <div className="crumbs">
        <Link href="/">Home</Link> / My profile
      </div>
      <h1 className="page-title">My profile</h1>

      <ProfileForm />
      <AccountOrders />
    </div>
  );
}
