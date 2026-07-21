import api from "./axios";

// ─── Types ────────────────────────────────────────────────────────────────────
export interface DjangoProfile {
  id: number;
  phone: string;
  first_name: string;
  last_name: string;
  is_verified: boolean;
  created_at: string;
}

export interface DjangoAddress {
  id: number;
  title: string;
  province: string;
  city: string;
  detail: string;
  postal_code: string;
  is_default: boolean;
  created_at: string;
}

export interface DjangoSizeStock {
  size: string;
  stock_quantity: number;
}

export interface DjangoCategory {
  id: number;
  name: string;
  slug: string;
  requires_size: boolean;
}

export interface DjangoProduct {
  id: number;
  name: string;
  category: DjangoCategory;
  description: string;
  weight: string;
  unit: string;
  wage_percent: string;
  profit_margin: string;
  final_price: number;
  requires_size: boolean;
  stock: number; // for sized products this is the summed per-size stock
  size_inventory: DjangoSizeStock[];
  image: string; // as-uploaded product image, used as-is everywhere
  is_active: boolean;
}

export interface DjangoHeroImage {
  id: number;
  image: string; // transparent cut-out served to the Home hero
  title: string;
  order: number;
}

export interface DjangoOrderItem {
  id: number;
  product_name: string;
  quantity: number;
  price_at_buy: number;
  subtotal: number;
}

export interface DjangoOrder {
  id: number;
  status: string;
  total_price: number;
  note: string;
  created_at: string;
  items: DjangoOrderItem[];
}

// ─── Auth API ─────────────────────────────────────────────────────────────────
export const authAPI = {
  requestOTP: (phone: string) => api.post("/accounts/otp/request/", { phone }),

  verifyOTP: (phone: string, code: string) => api.post("/accounts/otp/verify/", { phone, code }),

  register: (data: {
    phone: string;
    first_name: string;
    last_name: string;
    password: string;
    confirm: string;
  }) => api.post<{ access: string; refresh: string }>("/accounts/register/", data),

  login: (phone: string, password: string) =>
    api.post<{ access: string; refresh: string }>("/accounts/login/", { phone, password }),

  logout: () => api.post("/accounts/logout/", { refresh: localStorage.getItem("refresh") }),

  profile: () => api.get<DjangoProfile>("/accounts/profile/"),

  updateProfile: (data: { first_name?: string; last_name?: string }) =>
    api.patch<DjangoProfile>("/accounts/profile/", data),

  getAddresses: () => api.get<DjangoAddress[]>("/accounts/addresses/"),

  addAddress: (data: {
    title: string;
    province: string;
    city: string;
    detail: string;
    postal_code: string;
    is_default?: boolean;
  }) => api.post<DjangoAddress>("/accounts/addresses/", data),

  deleteAddress: (id: number) => api.delete(`/accounts/addresses/${id}/`),
};

// ─── Product API ──────────────────────────────────────────────────────────────
export const productAPI = {
  getAll: () => api.get<DjangoProduct[]>("/products/"),
  getById: (id: number) => api.get<DjangoProduct>(`/products/${id}/`),
};

// ─── Category API ─────────────────────────────────────────────────────────────
export const categoryAPI = {
  getAll: () => api.get<DjangoCategory[]>("/products/categories/"),
};

// ─── Hero API (Home page hero section ONLY) ─────────────────────────────────────
export const heroAPI = {
  getAll: () => api.get<DjangoHeroImage[]>("/products/hero/"),
};

// ─── Order API ────────────────────────────────────────────────────────────────
export const orderAPI = {
  create: (data: {
    address_id: number;
    items: { product_id: number; quantity: number; size?: string }[];
    note?: string;
  }) => api.post<DjangoOrder>("/orders/", data),

  getAll: () => api.get<DjangoOrder[]>("/orders/list/"),
  getById: (id: number) => api.get<DjangoOrder>(`/orders/${id}/`),
};

// ─── Payment API ──────────────────────────────────────────────────────────────
export const paymentAPI = {
  request: (orderId: number) =>
    api.post<{ payment_url: string; authority: string }>("/payments/request/", {
      order_id: orderId,
    }),

  verify: (authority: string, status: string) =>
    api.get<{ detail: string; ref_id?: string }>(
      `/payments/verify/?Authority=${authority}&Status=${status}`,
    ),
};

// ─── Helper: آدرس کامل عکس ───────────────────────────────────────────────────
// Derive the backend origin from the API URL by stripping a *trailing* "/api"
// (or "/api/") only. Using a plain .replace("/api", "") was fragile: it removes
// the first match anywhere, corrupting hosts that contain "api"
// (e.g. https://api.example.com/api). The API URL is never hardcoded.
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";
const BACKEND = API_URL.replace(/\/api\/?$/, "");

export const mediaUrl = (path?: string | null): string => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path; // already absolute (DRF builds these)
  return `${BACKEND}/${path.replace(/^\/+/, "")}`; // normalise leading slashes
};
