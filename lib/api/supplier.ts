/**
 * Supplier API client — typed wrappers over /supplier endpoints (مرحله ۵).
 */
import { api } from "@/lib/api/client";
import type { ShippingRequest } from "@/lib/api/orders";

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
  /** شناسه مرسوله — همان چیزی که PATCH /supplier/orders/{shipment}/ship می‌گیرد */
  shipment_id: number;
  order_number?: string;
  customer?: { name?: string; phone?: string };
  address?: string;
  status?: { value?: string; label?: string; color?: string };
  tracking?: {
    code?: string | null;
    company?: string | null;
    shipped_at?: string | null;
  };
  items?: {
    id: number;
    product_name?: string;
    variant_info?: string;
    quantity?: number;
    price?: number;
    total?: number;
  }[];
  created_at?: string;
}

export interface SupplierSettlement {
  id: number;
  uuid: string;
  amount?: number;
  status?: string;
  status_label?: string;
  status_color?: string;
  bank_info?: { shaba?: string; name?: string } | null;
  reference_id?: string | null;
  admin_note?: string | null;
  created_at?: string;
  settled_at?: string | null;
  human_date?: string;
}

export interface SupplierSettlementList {
  data: SupplierSettlement[];
  meta?: {
    current_page?: number;
    last_page?: number;
    total?: number;
    withdrawable_balance?: number;
    pending_balance?: number;
  };
}

export interface SupplierBankDetails {
  bank_name?: string | null;
  bank_account_name?: string | null;
  bank_card_number?: string | null;
  bank_iban?: string | null;
  is_complete?: boolean;
  is_locked?: boolean;
}

export interface SupplierShippingMethod {
  id: number;
  code: string;
  name: string;
  type?: string | null;
  tariffs_count: number;
  min_base_price?: number | string | null;
}

export interface SupplierLocation {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  delivery_radius_km: number | null;
  city_id: number | null;
  /** استانِ شهر انبار — برای پیش‌انتخاب در فرم انبار */
  province_id: number | null;
  city_name: string | null;
}

/** اطلاعات فروشگاه تامین‌کننده — همان چیزی که در تب تامین‌کنندهٔ سفارش ادمین دیده می‌شود */
export interface SupplierStoreInfo {
  shop_name: string | null;
  business_phone: string | null;
  address: string | null;
  mobile: string | null;
  email: string | null;
}

/** انبارِ «من» (فروشنده) با شهر و مختصات — مبدأ محاسبهٔ کرایه */
export interface SupplierWarehouse {
  id: number;
  supplier_id: number | null;
  name: string;
  address: string | null;
  city_id: number | null;
  province_id?: number | null;
  city_name: string | null;
  latitude: number | null;
  longitude: number | null;
  delivery_radius_km: number | null;
  has_coords?: boolean;
  is_default: boolean;
  status?: number;
}

export interface SupplierWarehousePayload {
  name: string;
  /** شهر انبار اجباری است — مبدأ محاسبهٔ کرایه */
  city_id: number;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  delivery_radius_km?: number | null;
  is_default?: boolean;
}

export interface SupplierShippingCatalog {
  data: SupplierShippingMethod[];
  warehouse_city_id: number | null;
  warehouse_city_name: string | null;
  /** انبارهای خود فروشنده برای انتخاب «انبار ارسال» محصول */
  warehouses?: { id: number; name: string; city_id: number | null; city_name: string | null; is_default: boolean; has_city: boolean }[];
  default_warehouse_id?: number | null;
}

export interface SupplierShippingRequestList {
  data: ShippingRequest[];
  meta?: { current_page: number; last_page: number; per_page: number; total: number };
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

/* ── سند تحویل بار به باربری (مانیفست) ─────────────────────────────── */

export interface SupplierReadyShipment {
  shipment_id: number;
  tracking_code?: string | null;
  order_number?: string | null;
  receiver_name?: string | null;
  receiver_phone?: string | null;
  shipping_city?: string | null;
  origin_city?: string | null;
  shipping_method?: string | null;
  status?: string | null;
  status_label?: string | null;
  weight_kg?: number;
  shipping_cost?: number;
  created_at?: string | null;
}

export interface SupplierManifest {
  id: number;
  number: string;
  carrier_name: string;
  tracking_number?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  shipment_count: number;
  total_weight_kg: number;
  total_cost: number;
  note?: string | null;
  handed_over_at?: string | null;
  created_at?: string | null;
}

export interface SupplierManifestShipment extends SupplierReadyShipment {
  status?: string | null;
  status_label?: string | null;
  weight_kg: number;
  cost: number;
}

export interface SupplierManifestDetail extends SupplierManifest {
  shipments: SupplierManifestShipment[];
}

export interface SupplierManifestReadyResponse {
  data: SupplierReadyShipment[];
  meta?: { current_page: number; last_page: number; per_page: number; total: number };
  summary?: { shipment_count: number; total_weight_kg: number };
}

export interface SupplierManifestListResponse {
  data: SupplierManifest[];
  meta?: { current_page: number; last_page: number; per_page: number; total: number };
  carriers?: string[];
}

export interface SupplierManifestHandoverPayload {
  shipment_ids: number[];
  carrier_name: string;
  tracking_number?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  note?: string | null;
}

export interface SupplierManifestHandoverResult {
  message: string;
  data: SupplierManifest;
  skipped: { shipment_id: number; reason: string }[];
}

export const supplierApi = {
  products: {
    list: () => api.get<Paginated<SupplierProduct>>("/supplier/products"),
    create: (payload: FormData) =>
      api.post("/supplier/products", payload, { headers: { "Content-Type": "multipart/form-data" } }),
  },
  orders: {
    list: () => api.get<Paginated<SupplierOrder>>("/supplier/orders"),
    detail: (orderNumber: string) =>
      api.get<SupplierOrder>(`/supplier/orders/${orderNumber}`).then((r) => r.data),
    markShipped: (
      shipmentId: number,
      payload?: { tracking_number?: string; driver_name?: string; driver_phone?: string }
    ) => api.patch(`/supplier/orders/${shipmentId}/ship`, payload ?? {}),
  },
  /** سند تحویل بار به باربری — فقط مرسوله‌ها و سندهای همین فروشنده */
  manifests: {
    ready: (params?: { search?: string; page?: number; per_page?: number }) =>
      api
        .get<SupplierManifestReadyResponse>("/supplier/manifests/ready", { params })
        .then((r) => r.data),
    list: (params?: { search?: string; carrier?: string; page?: number; per_page?: number }) =>
      api
        .get<SupplierManifestListResponse>("/supplier/manifests", { params })
        .then((r) => r.data),
    detail: (id: number) =>
      api
        .get<{ data: SupplierManifestDetail }>(`/supplier/manifests/${id}`)
        .then((r) => r.data.data),
    handover: (payload: SupplierManifestHandoverPayload) =>
      api
        .post<SupplierManifestHandoverResult>("/supplier/manifests", payload)
        .then((r) => r.data),
  },
  /** درخواست‌های استعلام کرایهٔ باربری مرسوله‌های این تأمین‌کننده (فاز ۴) */
  shippingRequests: {
    list: (params?: { status?: string; page?: number; per_page?: number }) =>
      api
        .get<SupplierShippingRequestList>("/supplier/shipping-requests", { params })
        .then((r) => r.data),
    quote: (
      id: number,
      payload: { quoted_cost: number; shipping_company?: string | null; note?: string | null }
    ) =>
      api
        .post<{ message: string; data: ShippingRequest }>(
          `/supplier/shipping-requests/${id}/quote`,
          payload
        )
        .then((r) => r.data),
    cancel: (id: number) =>
      api
        .post<{ message: string; data: ShippingRequest }>(
          `/supplier/shipping-requests/${id}/cancel`
        )
        .then((r) => r.data),
  },
  settlements: {
    list: () => api.get<SupplierSettlementList>("/supplier/settlements"),
    request: (payload: {
      amount: number;
      bank_info: { shaba: string; name: string };
    }) => api.post("/supplier/settlements/request", payload),
  },
  bankDetails: {
    get: () => api.get<SupplierBankDetails>("/supplier/bank-details").then((r) => r.data),
    save: (payload: {
      bank_name: string;
      bank_account_name: string;
      bank_card_number: string;
      bank_iban: string;
    }) => api.post("/supplier/bank-details", payload),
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
  /** اطلاعات فروشگاه: نام، تلفن و آدرس ثبت‌شده توسط خود تامین‌کننده */
  storeInfo: {
    get: () => api.get<SupplierStoreInfo>("/supplier/store-info").then((r) => r.data),
    save: (payload: { shop_name: string; business_phone?: string | null; address?: string | null }) =>
      api.patch("/supplier/store-info", payload),
  },
  /** انبارهای من — هر فروشنده می‌تواند چند انبار در شهرهای مختلف داشته باشد */
  warehouses: {
    list: () =>
      api.get<{ data: SupplierWarehouse[] }>("/supplier/warehouses").then((r) => r.data.data ?? []),
    create: (payload: SupplierWarehousePayload) =>
      api.post<{ data: SupplierWarehouse }>("/supplier/warehouses", payload),
    update: (id: number, payload: Partial<SupplierWarehousePayload>) =>
      api.patch<{ data: SupplierWarehouse }>(`/supplier/warehouses/${id}`, payload),
    remove: (id: number) => api.delete(`/supplier/warehouses/${id}`),
  },
  location: {
    get: () => api.get<SupplierLocation>("/supplier/location").then((r) => r.data),
    save: (payload: {
      /** null یعنی مختصات ثبت نشده — مبدأ فاصله مرکز شهر انبار می‌شود */
      lat: number | null;
      lng: number | null;
      address?: string;
      city_id?: number | null;
      delivery_radius_km?: number | null;
    }) => api.post("/supplier/location", payload),
  },
};
