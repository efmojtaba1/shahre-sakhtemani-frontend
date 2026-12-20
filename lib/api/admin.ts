/**
 * Admin API client — typed wrappers over /admin endpoints (مرحله ۴).
 * همه متدها Bearer token را از interceptor می‌گیرند.
 */
import { api } from "@/lib/api/client";
import type { PurchaseListItem } from "@/types/admin-product";

export interface Paginated<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; total: number };
}

export const adminApi = {
  // ── Products ──
  products: {
    list: (params?: Record<string, string | number>) =>
      api.get<Paginated<AdminProduct>>("/admin/products", { params }),
    single: (id: number) => api.get<{ data: AdminProduct }>(`/admin/products/${id}`),
    create: (payload: Record<string, unknown>) => api.post("/admin/products", payload),
    update: (id: number, payload: Record<string, unknown>) => api.put(`/admin/products/${id}`, payload),
    remove: (id: number) => api.delete(`/admin/products/${id}`),
    toggleStatus: (id: number) => api.post(`/admin/products/${id}/toggle-status`),
  },

  // ── Categories / Brands / Tags / Banners ──
  categories: {
    list: () => api.get<Paginated<AdminCategory>>("/admin/categories"),
    create: (payload: Record<string, unknown>) => api.post("/admin/categories", payload),
    update: (id: number, payload: Record<string, unknown>) => api.put(`/admin/categories/${id}`, payload),
    remove: (id: number) => api.delete(`/admin/categories/${id}`),
  },
  brands: {
    list: () => api.get<Paginated<AdminBrand>>("/admin/brands"),
    create: (payload: Record<string, unknown>) => api.post("/admin/brands", payload),
    update: (id: number, payload: Record<string, unknown>) => api.put(`/admin/brands/${id}`, payload),
    remove: (id: number) => api.delete(`/admin/brands/${id}`),
  },
  tags: {
    list: () => api.get<Paginated<{ id: number; name: string }>>("/admin/tags"),
    create: (payload: Record<string, unknown>) => api.post("/admin/tags", payload),
    remove: (id: number) => api.delete(`/admin/tags/${id}`),
  },
  banners: {
    list: () => api.get<Paginated<AdminBanner>>("/admin/banners"),
    create: (payload: FormData) =>
      api.post("/admin/banners", payload, { headers: { "Content-Type": "multipart/form-data" } }),
    remove: (id: number) => api.delete(`/admin/banners/${id}`),
  },

  // ── Users / Suppliers / Orders ──
  users: {
    list: (params?: Record<string, string | number>) =>
      api.get<Paginated<AdminUser>>("/admin/users", { params }),
  },
  suppliers: {
    list: () => api.get<Paginated<AdminSupplier>>("/admin/suppliers"),
    verify: (id: number) => api.patch(`/admin/suppliers/${id}/verify`),
  },
  orders: {
    list: (params?: Record<string, string | number>) =>
      api.get<Paginated<AdminOrder>>("/admin/orders", { params }),
    single: (id: number) => api.get<{ data: AdminOrder }>(`/admin/orders/${id}`),
    updateStatus: (id: number, status: string) =>
      api.post(`/admin/orders/${id}/status`, { status }).then((r) => r.data),
  },

  // ── Tickets / Posts / Shop features ──
  tickets: {
    list: () => api.get<Paginated<AdminTicket>>("/admin/tickets"),
  },
  posts: {
    list: () => api.get<Paginated<AdminPost>>("/admin/posts"),
    create: (payload: FormData) =>
      api.post("/admin/posts", payload, { headers: { "Content-Type": "multipart/form-data" } }),
    remove: (id: number) => api.delete(`/admin/posts/${id}`),
  },
  inquiries: {
    list: () => api.get<Paginated<AdminInquiry>>("/admin/shop-inquiries"),
  },
  exportRequests: {
    list: () => api.get<Paginated<AdminExportRequest>>("/admin/export-requests"),
  },
  marketPrices: {
    list: () => api.get<Paginated<AdminMarketPrice>>("/admin/market-prices"),
    create: (payload: Record<string, unknown>) => api.post("/admin/market-prices", payload),
  },
};

// ── Types (minimal — expand as pages need) ──
export interface AdminProduct { id: number; name?: string; title?: string; price?: number; status?: string; image?: string | null; [k: string]: unknown }
export interface AdminCategory { id: number; name?: string; [k: string]: unknown }
export interface AdminBrand { id: number; name?: string; [k: string]: unknown }
export interface AdminBanner { id: number; title?: string; image?: string | null; [k: string]: unknown }
export interface AdminUser { id: number; name?: string; mobile?: string; [k: string]: unknown }
export interface AdminSupplier { id: number; status?: string; [k: string]: unknown }
export interface AdminOrder { id: number; order_number?: string; total?: number; status?: string; [k: string]: unknown }
export interface AdminPost { id: number; title?: string; status?: string; [k: string]: unknown }
export interface AdminInquiry { id: number; [k: string]: unknown }
export interface AdminExportRequest { id: number; [k: string]: unknown }
export interface AdminMarketPrice { id: number; product?: string; price?: number; date?: string; [k: string]: unknown }

// ── Deep admin modules (P3 gaps) ──
export const adminExtrasApi = {
  withdrawals: {
    list: () => api.get("/admin/withdrawals").then((r) => r.data),
    update: (id: number, payload: Record<string, unknown>) =>
      api.post(`/admin/withdrawals/${id}`, payload).then((r) => r.data),
  },
  shipments: {
    list: () => api.get("/admin/shipments").then((r) => r.data),
    update: (id: number, payload: Record<string, unknown>) =>
      api.post(`/admin/shipments/${id}/status`, payload).then((r) => r.data),
    /** ارسال دوبارهٔ مرسولهٔ گم/مرجوع — مرسولهٔ جایگزین می‌سازد */
    reship: (id: number) =>
      api.post(`/admin/shipments/${id}/reship`).then((r) => r.data),
    /** ثبت مرسوله نزد شرکت حمل (بدون سرویس = سرویس متصل به روش ارسال) */
    book: (id: number, payload: Record<string, unknown> = {}) =>
      api.post(`/admin/shipments/${id}/book`, payload).then((r) => r.data),
    /** لغو بوکینگ نزد شرکت حمل */
    cancelCarrier: (id: number) =>
      api.post(`/admin/shipments/${id}/cancel-carrier`).then((r) => r.data),
    /** دریافت آخرین وضعیت از شرکت حمل */
    refreshTracking: (id: number) =>
      api.post(`/admin/shipments/${id}/refresh-tracking`).then((r) => r.data),
    /** برچسب ارسال (فایل) */
    labelUrl: (id: number) => `/backend/admin/shipments/${id}/label`,
  },
  attributes: {
    list: () => api.get("/admin/attributes").then((r) => r.data),
    create: (payload: Record<string, unknown>) => api.post("/admin/attributes", payload).then((r) => r.data),
  },
  flashSales: {
    list: () => api.get("/admin/flash-sales").then((r) => r.data),
    create: (payload: Record<string, unknown>) => api.post("/admin/flash-sales", payload).then((r) => r.data),
  },
  settings: {
    get: () => api.get("/admin/settings").then((r) => r.data),
    updateBulk: (payload: Record<string, unknown>) =>
      api.patch("/admin/settings/update-bulk", payload).then((r) => r.data),
  },
  analytics: {
    summary: () => api.get("/admin/analytics/summary").then((r) => r.data),
    monthly: () => api.get("/admin/analytics/monthly").then((r) => r.data),
  },
};

// ── Roles / Permissions / Tickets / DiscountCodes (Coffeshop parity) ──
export const adminRolesApi = {
  list: () => api.get("/admin/roles").then((r) => r.data),
  permissions: () => api.get("/admin/permissions").then((r) => r.data),
};

export interface AdminTicket {
  id: number;
  subject?: string;
  department?: string;
  status?: string;
  user?: { id: number; name?: string; mobile?: string } | null;
  [k: string]: unknown;
}

export const adminTicketsApi = {
  list: () => api.get("/admin/tickets").then((r) => r.data),
  // بک‌اند پیام‌ها را از مسیر messages می‌دهد/می‌گیرد و فیلد ارسال body است
  show: (id: number) => api.get(`/admin/tickets/${id}/messages`).then((r) => r.data),
  reply: (id: number, message: string) =>
    api.post(`/admin/tickets/${id}/messages`, { body: message }).then((r) => r.data),
};

export interface AdminDiscountCode {
  id: number;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  min_purchase_amount?: number | null;
  usage_limit?: number | null;
  start_date?: string | null;
  end_date?: string | null;
}

export const adminDiscountApi = {
  list: () => api.get("/admin/discount-codes").then((r) => r.data),
  create: (payload: Record<string, unknown>) =>
    api.post("/admin/discount-codes", payload).then((r) => r.data),
  update: (id: number, payload: Record<string, unknown>) =>
    api.put(`/admin/discount-codes/${id}`, payload).then((r) => r.data),
  remove: (id: number) => api.delete(`/admin/discount-codes/${id}`).then((r) => r.data),
};

export interface AdminRole {
  id: number;
  name?: string;
  [k: string]: unknown;
}

// ── Purchase list (لیست خرید — تنوع‌های زیر نقطه سفارش) ──
export const adminPurchaseListApi = {
  list: (params?: Record<string, string | number>) =>
    api
      .get<{ data: PurchaseListItem[]; meta: { total: number; current_page: number; last_page: number } }>(
        "/admin/purchase-list",
        { params },
      )
      .then((r) => r.data),
};
