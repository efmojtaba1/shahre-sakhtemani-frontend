/**
 * Supplier API client — typed wrappers over /supplier endpoints (مرحله ۵).
 */
import { api } from "@/lib/api/client";

export interface Paginated<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; total: number };
}

export interface SupplierProduct {
  id: number;
  name?: string;
  price?: number;
  is_active?: boolean;
  status?: string;
  approval_status?: "pending" | "approved" | "rejected";
  rejection_reasons?: string[] | null;
  [k: string]: unknown;
}

export interface SupplierOrder {
  id: number;
  order_number?: string;
  status?: string;
  total?: number;
  shipment?: { id: number; status?: string } | null;
  [k: string]: unknown;
}

export interface SupplierSettlement {
  id: number;
  amount?: number;
  status?: string;
  [k: string]: unknown;
}

export interface SupplierShippingMethod {
  id: number;
  code: string;
  name: string;
  type?: string | null;
  routes_count: number;
  min_base_price?: number | string | null;
}

export interface SupplierLocation {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  delivery_radius_km: number | null;
  city_id: number | null;
  city_name: string | null;
}

export interface SupplierShippingCatalog {
  data: SupplierShippingMethod[];
  warehouse_city_id: number | null;
  warehouse_city_name: string | null;
}


export interface SupplierTicketMessage {
  id: number;
  content?: string;
  user_id?: number;
  created_at?: string;
  user?: { id: number; display_name?: string; first_name?: string; last_name?: string } | null;
}

export interface SupplierTicket {
  id: number;
  uuid: string;
  subject?: string;
  department?: string;
  priority?: string;
  status?: string;
  created_at?: string;
  user?: { id: number; display_name?: string; first_name?: string; last_name?: string } | null;
  order?: { id: number; order_number?: string } | null;
  messages?: SupplierTicketMessage[];
}

export const supplierApi = {
  products: {
    list: () => api.get<Paginated<SupplierProduct>>("/supplier/products"),
    create: (payload: FormData) =>
      api.post("/supplier/products", payload, { headers: { "Content-Type": "multipart/form-data" } }),
  },
  orders: {
    list: () => api.get<Paginated<SupplierOrder>>("/supplier/orders"),
    markShipped: (shipmentId: number) => api.patch(`/supplier/orders/${shipmentId}/ship`),
  },
  settlements: {
    list: () => api.get<Paginated<SupplierSettlement>>("/supplier/settlements"),
    request: (payload: { amount: number }) => api.post("/supplier/settlements/request", payload),
  },
  analytics: {
    summary: () => api.get("/supplier/analytics/summary").then((r) => r.data),
    chart: () => api.get("/supplier/analytics/chart").then((r) => r.data),
    /** آمار دوره‌ای فروش + هشدار موجودی کم — GET /supplier/statistics */
    statistics: (params?: { period?: "this_month" | "last_month"; days?: number }) =>
      api.get("/supplier/statistics", { params }).then((r) => r.data),
  },
  tickets: {
    list: () => api.get<Paginated<SupplierTicket>>("/supplier/tickets"),
    reply: (uuid: string, message: string) =>
      api.post(`/supplier/tickets/${uuid}/reply`, { message }),
  },
  /** مدارک فروشندگی — وضعیت درخواست و آپلود مدرک */
  documents: {
    status: () => api.get("/user/supplier-request").then((r) => r.data),
    upload: (form: FormData) =>
      api.post("/user/supplier-request/documents", form, {
        headers: { "Content-Type": "multipart/form-data" },
      }),
  },
  dashboard: () => api.get("/supplier/dashboard"),
  /** کاتالوگ خواندنی روش‌های ارسال + شهر انبار فعلی */
  shippingMethods: () =>
    api.get<SupplierShippingCatalog>("/supplier/shipping-methods").then((r) => r.data),
  location: {
    get: () => api.get<SupplierLocation>("/supplier/location").then((r) => r.data),
    save: (payload: {
      lat: number;
      lng: number;
      address?: string;
      city_id?: number | null;
      delivery_radius_km?: number | null;
    }) => api.post("/supplier/location", payload),
  },
};
