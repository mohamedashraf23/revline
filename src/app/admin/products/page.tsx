import { AdminProducts } from "@/components/admin/AdminProducts";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return <AdminProducts initialStatus={status ?? ""} />;
}
