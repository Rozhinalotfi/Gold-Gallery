/**
 * Admin-panel API client.
 *
 * Deliberately separate from the storefront `api` instance: the admin session
 * uses its own JWT tokens (stored under `admin_access`/`admin_refresh`) so an
 * admin can be logged into the panel independently of a customer session, and a
 * 401 here redirects to the admin login rather than the storefront one.
 */
import axios from "axios";

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api";

export const ADMIN_ACCESS_KEY = "admin_access";
export const ADMIN_REFRESH_KEY = "admin_refresh";

export const adminTokens = {
  get access() {
    return localStorage.getItem(ADMIN_ACCESS_KEY);
  },
  save(access: string, refresh: string) {
    localStorage.setItem(ADMIN_ACCESS_KEY, access);
    localStorage.setItem(ADMIN_REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ADMIN_ACCESS_KEY);
    localStorage.removeItem(ADMIN_REFRESH_KEY);
  },
};

const adminApi = axios.create({
  baseURL: `${BASE}/admin`,
  headers: { "Content-Type": "application/json" },
});

adminApi.interceptors.request.use((config) => {
  const token = localStorage.getItem(ADMIN_ACCESS_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

adminApi.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem(ADMIN_REFRESH_KEY);
        if (!refresh) throw new Error("no_refresh");
        const res = await axios.post(`${BASE}/token/refresh/`, { refresh });
        localStorage.setItem(ADMIN_ACCESS_KEY, res.data.access);
        original.headers.Authorization = `Bearer ${res.data.access}`;
        return adminApi(original);
      } catch {
        adminTokens.clear();
        if (typeof window !== "undefined") window.location.href = "/admin/login";
      }
    }
    return Promise.reject(error);
  },
);

// ─── Types ─────────────────────────────────────────────────────────────────────
export interface AdminUser {
  id: number;
  phone: string;
  first_name: string;
  last_name: string;
  role: "admin" | "superadmin";
  is_superadmin: boolean;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  product_count: number;
  requires_size: boolean;
}

export interface AdminSizeRow {
  id: number;
  size: string;
  stock_quantity: number;
}

export interface AdminProduct {
  id: number;
  name: string;
  category: AdminCategory | null;
  description: string;
  weight: string;
  unit: string;
  wage_percent: string | null;
  profit_margin: string | null;
  base_price: number;
  final_price: number;
  stock: number;
  total_stock: number;
  requires_size: boolean;
  size_inventory: AdminSizeRow[];
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminHeroImage {
  id: number;
  image_url: string | null;
  title: string;
  order: number;
  is_active: boolean;
  created_at: string;
}

export interface AdminOrderItem {
  id: number;
  product_id: number;
  product_name: string;
  size: string;
  quantity: number;
  price_at_buy: number;
  subtotal: number;
}

export interface AdminOrderListRow {
  id: number;
  customer: { name: string; phone: string };
  status: string;
  status_label: string;
  total_price: number;
  item_count: number;
  created_at: string;
}

export interface AdminOrderDetail extends Omit<AdminOrderListRow, "item_count"> {
  address: { city: string; province: string; detail: string; postal_code: string };
  note: string;
  items: AdminOrderItem[];
  updated_at: string;
}

export interface DashboardStats {
  products: number;
  active_products: number;
  categories: number;
  orders: number;
  orders_by_status: Record<string, number>;
  revenue: number;
  low_stock: number;
  recent_orders: AdminOrderListRow[];
}

export interface ProductWritePayload {
  name: string;
  category_id: number;
  description: string;
  weight: string;
  unit: string;
  wage_percent?: string | null;
  profit_margin?: string | null;
  stock: number;
  is_active: boolean;
  image?: File | null;
}

/** Build the request body: multipart when an image File is attached, else JSON. */
function productBody(payload: Partial<ProductWritePayload>) {
  const { image, ...rest } = payload;
  if (image instanceof File) {
    const fd = new FormData();
    Object.entries(rest).forEach(([k, v]) => {
      if (v !== undefined && v !== null) fd.append(k, String(v));
    });
    fd.append("image", image);
    return { data: fd, headers: { "Content-Type": "multipart/form-data" } };
  }
  return { data: rest, headers: undefined };
}

/** Hero create/update body — multipart when an image File is attached. */
function heroBody(payload: { title?: string; order?: number; is_active?: boolean; image?: File | null }) {
  const { image, ...rest } = payload;
  if (image instanceof File) {
    const fd = new FormData();
    Object.entries(rest).forEach(([k, v]) => {
      if (v !== undefined && v !== null) fd.append(k, String(v));
    });
    fd.append("image", image);
    return { data: fd, headers: { "Content-Type": "multipart/form-data" } };
  }
  return { data: rest, headers: undefined };
}

// ─── Endpoints ──────────────────────────────────────────────────────────────
export const adminAPI = {
  login: (phone: string, password: string) =>
    adminApi.post<{ access: string; refresh: string; user: AdminUser }>("/login/", {
      phone,
      password,
    }),
  me: () => adminApi.get<AdminUser>("/me/"),
  dashboard: () => adminApi.get<DashboardStats>("/dashboard/"),

  // Products
  listProducts: (params?: { search?: string; category?: string; is_active?: string }) =>
    adminApi.get<AdminProduct[]>("/products/", { params }),
  getProduct: (id: number | string) => adminApi.get<AdminProduct>(`/products/${id}/`),
  createProduct: (payload: ProductWritePayload) => {
    const { data, headers } = productBody(payload);
    return adminApi.post<AdminProduct>("/products/", data, { headers });
  },
  updateProduct: (id: number | string, payload: Partial<ProductWritePayload>) => {
    const { data, headers } = productBody(payload);
    return adminApi.patch<AdminProduct>(`/products/${id}/`, data, { headers });
  },
  deleteProduct: (id: number | string) => adminApi.delete(`/products/${id}/`),

  // Per-size inventory (nested under a product)
  listSizes: (productId: number | string) =>
    adminApi.get<AdminSizeRow[]>(`/products/${productId}/sizes/`),
  addSize: (productId: number | string, size: string, stock_quantity: number) =>
    adminApi.post<AdminSizeRow>(`/products/${productId}/sizes/`, { size, stock_quantity }),
  updateSize: (productId: number | string, sizeId: number, patch: Partial<AdminSizeRow>) =>
    adminApi.patch<AdminSizeRow>(`/products/${productId}/sizes/${sizeId}/`, patch),
  deleteSize: (productId: number | string, sizeId: number) =>
    adminApi.delete(`/products/${productId}/sizes/${sizeId}/`),

  // Hero images (Home page hero section ONLY)
  listHero: () => adminApi.get<AdminHeroImage[]>("/hero/"),
  createHero: (payload: { title?: string; order?: number; is_active?: boolean; image: File }) => {
    const { data, headers } = heroBody(payload);
    return adminApi.post<AdminHeroImage>("/hero/", data, { headers });
  },
  updateHero: (
    id: number,
    payload: { title?: string; order?: number; is_active?: boolean; image?: File | null },
  ) => {
    const { data, headers } = heroBody(payload);
    return adminApi.patch<AdminHeroImage>(`/hero/${id}/`, data, { headers });
  },
  deleteHero: (id: number) => adminApi.delete(`/hero/${id}/`),

  // Categories
  listCategories: () => adminApi.get<AdminCategory[]>("/categories/"),
  createCategory: (name: string, slug: string) =>
    adminApi.post<AdminCategory>("/categories/", { name, slug }),
  updateCategory: (id: number, patch: { name?: string; slug?: string }) =>
    adminApi.patch<AdminCategory>(`/categories/${id}/`, patch),
  deleteCategory: (id: number) => adminApi.delete(`/categories/${id}/`),

  // Orders
  listOrders: (params?: { status?: string; search?: string }) =>
    adminApi.get<AdminOrderListRow[]>("/orders/", { params }),
  getOrder: (id: number | string) => adminApi.get<AdminOrderDetail>(`/orders/${id}/`),
  updateOrderStatus: (id: number | string, status: string) =>
    adminApi.patch<AdminOrderDetail>(`/orders/${id}/`, { status }),
};

export default adminApi;
