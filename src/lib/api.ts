import { getAccessToken } from "./auth/token";
import type {
  Cart,
  Category,
  GarageVehicle,
  ModelSearchHit,
  Order,
  OrderSummary,
  PaymentDetails,
  ProductDetail,
  ProductList,
  ProductQuery,
  ShippingAddress,
  VehicleModel,
  VehicleOptions,
} from "./types";

/**
 * Server components talk to the API over the internal address (which may differ
 * inside Docker); the browser always uses the public one.
 */
const BASE =
  typeof window === "undefined"
    ? process.env.API_URL_INTERNAL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"
    : process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fields?: { field: string; message: string }[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query): string {
  const url = new URL(path, BASE);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

export async function request<T>(
  path: string,
  options: RequestInit & { query?: Query; auth?: boolean } = {},
): Promise<T> {
  const { query, auth = true, ...init } = options;

  const headers: Record<string, string> = {
    // The browser sets its own multipart boundary for FormData.
    ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (auth) {
    const token = await getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(buildUrl(path, query), {
    ...init,
    headers,
    cache: init.cache ?? "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    let code: string | undefined;
    let fields: { field: string; message: string }[] | undefined;
    try {
      const body = await response.json();
      // The API wraps every error as {error: {code, message, detail}}.
      if (body?.error) {
        code = body.error.code;
        message = body.error.message ?? message;
        if (Array.isArray(body.error.detail)) {
          fields = body.error.detail;
          if (fields?.length) message = `${message}: ${fields[0].message}`;
        }
      } else if (typeof body?.detail === "string") {
        message = body.detail;
      }
    } catch {
      /* non-JSON error body — keep the generic message */
    }
    throw new ApiError(message, response.status, code, fields);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/* ---------------------------------------------------------------- catalog */

export const getCategories = () => request<Category[]>("/api/categories");

export const getProducts = (query: ProductQuery) =>
  request<ProductList>("/api/products", { query: query as Query });

export const getBestSellers = (query: { limit?: number; cart_id?: string } = {}) =>
  request<ProductList>("/api/products/best-sellers", { query });

export const getProduct = (key: string, query: { cart_id?: string } = {}) =>
  request<ProductDetail>(`/api/products/${encodeURIComponent(key)}`, { query });

export const getRelatedProducts = (
  key: string,
  query: { limit?: number; cart_id?: string } = {},
) => request<ProductList>(`/api/products/${encodeURIComponent(key)}/related`, { query });

/* --------------------------------------------------------------- vehicles */

export const getVehicleOptions = () => request<VehicleOptions>("/api/vehicles/options");

export const getModelsForMake = (makeSlug: string, year?: number) =>
  request<VehicleModel[]>(`/api/vehicles/makes/${encodeURIComponent(makeSlug)}/models`, {
    query: { year },
  });

export const searchModels = (q: string, query: { limit?: number; year?: number } = {}) =>
  request<ModelSearchHit[]>("/api/vehicles/search", { query: { q, ...query } });

/* ----------------------------------------------------------------- garage */

export const getGarage = (cartId?: string) =>
  request<GarageVehicle[]>("/api/garage", { query: { cart_id: cartId } });

export const addGarageVehicle = (
  vehicle: { year: number; make_slug: string; model_slug: string; nickname?: string | null },
  cartId?: string,
) =>
  request<GarageVehicle>("/api/garage", {
    method: "POST",
    query: { cart_id: cartId },
    body: JSON.stringify(vehicle),
  });

export const removeGarageVehicle = (id: number, cartId?: string) =>
  request<void>(`/api/garage/${id}`, { method: "DELETE", query: { cart_id: cartId } });

/* ---------------------------------------------------------------- account */

export const getMyOrders = () => request<OrderSummary[]>("/api/account/orders");

/**
 * The signed-in shopper's cart. A guest cart passed along is merged into it,
 * together with the vehicles saved against it.
 */
export const claimCart = (guestCartId?: string) =>
  request<Cart>("/api/account/cart", {
    method: "POST",
    body: JSON.stringify({ guest_cart_id: guestCartId ?? null }),
  });

/* ------------------------------------------------------------------- cart */

export const createCart = () => request<Cart>("/api/carts", { method: "POST" });

export const getCart = (cartId: string) => request<Cart>(`/api/carts/${cartId}`);

export const addCartItem = (cartId: string, productId: string, quantity = 1) =>
  request<Cart>(`/api/carts/${cartId}/items`, {
    method: "POST",
    body: JSON.stringify({ product_id: productId, quantity }),
  });

export const setCartItemQuantity = (cartId: string, productId: string, quantity: number) =>
  request<Cart>(`/api/carts/${cartId}/items/${productId}`, {
    method: "PATCH",
    body: JSON.stringify({ quantity }),
  });

export const removeCartItem = (cartId: string, productId: string) =>
  request<Cart>(`/api/carts/${cartId}/items/${productId}`, { method: "DELETE" });

/** Selects a garage entry, or saves an ad-hoc vehicle and selects it. */
export const setCartVehicle = (
  cartId: string,
  vehicle:
    | { garage_vehicle_id: number }
    | { year: number; make_slug: string; model_slug: string },
) =>
  request<Cart>(`/api/carts/${cartId}/vehicle`, {
    method: "PUT",
    body: JSON.stringify(vehicle),
  });

export const clearCartVehicle = (cartId: string) =>
  request<Cart>(`/api/carts/${cartId}/vehicle`, { method: "DELETE" });

/* ----------------------------------------------------------------- orders */

export const placeOrder = (payload: {
  cart_id: string;
  email?: string;
  shipping: ShippingAddress;
  payment: PaymentDetails;
}) => request<Order>("/api/orders", { method: "POST", body: JSON.stringify(payload) });

/** By opaque id: order numbers are sequential, so the API does not serve them to guests. */
export const getOrder = (orderId: string) =>
  request<Order>(`/api/orders/${encodeURIComponent(orderId)}`);

/* ---------------------------------------------------------------- helpers */

export const money = (value: number) => `$${value.toFixed(2)}`;
