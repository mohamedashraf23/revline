import { request } from "./api";
import type { Category, CategoryShape, Order, OrderStatus, ProductDetail } from "./types";

/** The admin panel's half of the API. Every call needs an admin's token. */

export interface Page<T> {
  total: number;
  page: number;
  page_size: number;
  results: T[];
}

export type ProductStatus = "pending" | "approved" | "rejected";

export interface ManagedProduct extends ProductDetail {
  status: ProductStatus;
  rejection_reason: string | null;
  seller_id: string | null;
}

export interface FitmentInput {
  make_slug: string;
  /** Null covers every model of the make. */
  model_slug: string | null;
  year_min: number;
  year_max: number;
  note: string | null;
}

export interface ProductInput {
  name: string;
  description: string;
  /** Before any discount. The API works out what the shopper pays. */
  price: number;
  discount_percent: number;
  stock_quantity: number;
  category_id: string;
  brand: string;
  type: "OEM" | "Performance";
  tags: string[];
  images: string[];
  warranty: string;
  weight_grams: number;
  universal_fit: boolean;
  fitment_note: string;
  fitments: FitmentInput[];
}

export interface CategoryInput {
  name: string;
  shape: CategoryShape;
  blurb: string;
  featured: boolean;
}

export interface Tag {
  id: number;
  slug: string;
  name: string;
  product_count: number;
}

export interface Seller {
  user_id: string;
  store_name: string;
  description: string;
  suspended: boolean;
  created_at: string;
}

export interface Sales {
  days: number;
  order_count: number;
  units_sold: number;
  revenue: number;
  by_status: Partial<Record<OrderStatus, number>>;
  by_day: { date: string; units_sold: number; revenue: number }[];
  by_category: { category: string; units_sold: number; revenue: number }[];
  top_products: { product_id: string; name: string; units_sold: number; revenue: number }[];
}

const send = <T>(method: string, path: string, body?: unknown) =>
  request<T>(`/api/admin${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const id = encodeURIComponent;

export const getSales = (days: number) =>
  request<Sales>("/api/admin/analytics", { query: { days } });

export const listProducts = (query: { status?: string; search?: string; page?: number }) =>
  request<Page<ManagedProduct>>("/api/admin/products", { query });
export const createProduct = (product: ProductInput) =>
  send<ManagedProduct>("POST", "/products", product);
export const updateProduct = (productId: string, changes: Partial<ProductInput>) =>
  send<ManagedProduct>("PATCH", `/products/${id(productId)}`, changes);
export const deleteProduct = (productId: string) =>
  send<void>("DELETE", `/products/${id(productId)}`);
export const moderateProduct = (
  productId: string,
  status: "approved" | "rejected",
  reason?: string,
) => send<ManagedProduct>("POST", `/products/${id(productId)}/moderation`, { status, reason });
export const featureProduct = (productId: string, featured: boolean) =>
  send<ManagedProduct>("PUT", `/products/${id(productId)}/featured`, { featured });

export function uploadImage(file: File) {
  const body = new FormData();
  body.append("file", file);
  return request<{ url: string }>("/api/uploads", { method: "POST", body });
}

export const listOrders = (query: { status?: string; page?: number }) =>
  request<Page<Order>>("/api/admin/orders", { query });
export const setOrderStatus = (orderId: string, status: OrderStatus) =>
  send<Order>("PATCH", `/orders/${id(orderId)}/status`, { status });

export const createCategory = (category: CategoryInput) =>
  send<Category>("POST", "/categories", category);
export const updateCategory = (categoryId: string, changes: Partial<CategoryInput>) =>
  send<Category>("PATCH", `/categories/${id(categoryId)}`, changes);
export const deleteCategory = (categoryId: string) =>
  send<void>("DELETE", `/categories/${id(categoryId)}`);

export const listTags = () => request<Tag[]>("/api/admin/tags");
export const createTag = (name: string) => send<Tag>("POST", "/tags", { name });
export const renameTag = (tagId: number, name: string) =>
  send<Tag>("PATCH", `/tags/${tagId}`, { name });
export const deleteTag = (tagId: number) => send<void>("DELETE", `/tags/${tagId}`);

export const listSellers = () => request<Seller[]>("/api/admin/sellers");
export const suspendSeller = (userId: string, suspended: boolean) =>
  send<Seller>("PUT", `/sellers/${id(userId)}/suspended`, { suspended });

export const sendPromotion = (promotion: { title: string; body: string; link: string | null }) =>
  send<{ recipients: number }>("POST", "/promotions", promotion);
