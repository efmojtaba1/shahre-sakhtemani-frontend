"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";

/** ترجمهٔ یک روش ارسال */
export interface AdminShippingMethodTranslation {
  name: string | null;
  description: string | null;
}

/** گزینهٔ نوع روش ارسال (از اینام ShippingMethodType در بک‌اند) */
export interface AdminShippingMethodTypeOption {
  value: string;
  label: string;
  hint: string;
}

/**
 * یک روش ارسال کامل — کاتالوگ مشترک ادمین/فروشندگان.
 * رفتار روش با `type` تعیین می‌شود؛ `code` فقط شناسهٔ یکتاست.
 */
export interface AdminShippingMethod {
  id: number;
  code: string;
  type: string | null;
  type_label: string | null;
  base_cost: number;
  max_weight: number | null;
  is_active: boolean;
  /** تعداد پله‌های کارت تعرفهٔ مسافتی این روش */
  tariffs_count: number;
  translations: { locale: string; name: string | null; description: string | null }[];
  fa: AdminShippingMethodTranslation;
  en: AdminShippingMethodTranslation;
  ar: AdminShippingMethodTranslation;
}

/** نام نمایشی روش (فارسی، بعد هر ترجمه‌ای که هست، بعد کد) */
export function shippingMethodName(method: AdminShippingMethod): string {
  return method.fa?.name || method.en?.name || method.ar?.name || method.code;
}

/** شکل ورودی ایجاد/ویرایش روش ارسال */
export interface AdminShippingMethodInput {
  code?: string | null;
  type: string;
  base_cost?: number | null;
  max_weight?: number | null;
  is_active?: boolean;
  fa: AdminShippingMethodTranslation;
  en?: AdminShippingMethodTranslation;
  ar?: AdminShippingMethodTranslation;
}

/**
 * یک پله از «کارت تعرفهٔ مسافتی» روش ارسال — جایگزین مسیرهای شهر×شهر.
 *
 * هر پله یک بازهٔ فاصله (کیلومتر) با نرخ‌های پایه/کیلومتر/کیلوگرم/تن است.
 * `supplier_id = null` یعنی تعرفهٔ پیش‌فرض پلتفرم.
 */
export interface AdminShippingTariff {
  id: number;
  shipping_method_id: number;
  shipping_method_name: string | null;
  supplier_id: number | null;
  supplier_name: string | null;
  min_km: number;
  max_km: number | null;
  band_label: string;
  base_price: number;
  price_per_km: number;
  price_per_kg: number;
  price_per_ton: number;
  min_charge: number;
  loading_fee: number;
  floor_fee: number;
  max_weight_limit: number | null;
  free_over_amount: number | null;
  estimated_days: number | null;
  is_active: boolean;
}

/** شکل ورودی ایجاد/ویرایش پلهٔ تعرفه */
export interface AdminShippingTariffInput {
  shipping_method_id: number;
  supplier_id: number | null;
  min_km: number;
  max_km: number | null;
  base_price: number;
  price_per_km: number;
  price_per_kg: number;
  price_per_ton: number;
  min_charge: number;
  loading_fee: number;
  floor_fee: number;
  max_weight_limit: number | null;
  free_over_amount: number | null;
  estimated_days: number | null;
  is_active: boolean;
}

const SHIPPING_TARIFFS_KEY = ["admin", "shippingTariffs"] as const;

export interface AdminLocationOption {
  id: number;
  name: string;
  province_id?: number;
}

export function useAdminProvinces() {
  return useQuery({
    queryKey: ["admin", "provinces"] as const,
    queryFn: () =>
      queryFetch<{ data: AdminLocationOption[] }>("/backend/admin/locations/provinces").then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}

export function useAdminCities() {
  return useQuery({
    queryKey: ["admin", "cities"] as const,
    queryFn: () =>
      queryFetch<{ data: AdminLocationOption[] }>("/backend/admin/locations/cities").then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}

const SHIPPING_METHODS_KEY = ["admin", "shippingMethods"] as const;

/**
 * کاتالوگ روش‌های ارسال + گزینه‌های نوع.
 * روش‌ها را ادمین می‌سازد؛ همهٔ فروشندگان از همین لیست استفاده می‌کنند.
 */
export function useAdminShippingMethods() {
  return useQuery({
    queryKey: SHIPPING_METHODS_KEY,
    queryFn: () =>
      queryFetch<{ data: AdminShippingMethod[]; types: AdminShippingMethodTypeOption[] }>(
        "/backend/admin/shipping-methods"
      ).then((r) => ({
        methods: r.data ?? [],
        types: r.types ?? [],
      })),
    staleTime: 60_000,
  });
}

export function useCreateShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AdminShippingMethodInput) =>
      queryFetch<{ data: AdminShippingMethod }>("/backend/admin/shipping-methods", {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SHIPPING_METHODS_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "shippingMethodsSelectable"] });
      qc.invalidateQueries({ queryKey: SHIPPING_TARIFFS_KEY });
    },
  });
}

export function useUpdateShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: AdminShippingMethodInput }) =>
      queryFetch<{ data: AdminShippingMethod }>(`/backend/admin/shipping-methods/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SHIPPING_METHODS_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "shippingMethodsSelectable"] });
      qc.invalidateQueries({ queryKey: SHIPPING_TARIFFS_KEY });
    },
  });
}

export function useDeleteShippingMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, force = false }: { id: number; force?: boolean }) =>
      queryFetch<{ message: string }>(
        `/backend/admin/shipping-methods/${id}${force ? "?force=1" : ""}`,
        { method: "DELETE", timeoutMs: ADMIN_WRITE_TIMEOUT_MS }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SHIPPING_METHODS_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "shippingMethodsSelectable"] });
      qc.invalidateQueries({ queryKey: SHIPPING_TARIFFS_KEY });
    },
  });
}

/**
 * روش‌های ارسال قابل انتخاب برای محصول (تب ۵ فرم محصول).
 */
export interface SelectableShippingMethod {
  id: number;
  code: string;
  name: string;
  description: string | null;
  type: string | null;
  tariffs_count: number;
  min_base_price: number | null;
  max_base_price: number | null;
  min_estimated_days: number | null;
  max_estimated_days: number | null;
  max_weight_limit: number | null;
}

export function useSelectableShippingMethods(supplierId?: number | null) {
  return useQuery({
    queryKey: ["admin", "shippingMethodsSelectable", supplierId ?? null] as const,
    queryFn: () =>
      queryFetch<{ data: SelectableShippingMethod[] }>(
        `/backend/admin/shipping-methods/selectable${supplierId ? `?supplier_id=${supplierId}` : ""}`
      ).then((r) => r.data ?? []),
    staleTime: 60_000,
  });
}

/* ── کارت تعرفهٔ مسافتی ──────────────────────────────────────────── */

export function useAdminShippingTariffs(params?: { methodId?: number | null }) {
  const methodId = params?.methodId ?? null;
  return useQuery({
    queryKey: [...SHIPPING_TARIFFS_KEY, methodId] as const,
    queryFn: () =>
      queryFetch<{ data: AdminShippingTariff[] }>(
        `/backend/admin/shipping-tariffs${methodId ? `?method_id=${methodId}` : ""}`
      ).then((r) => r.data ?? []),
    staleTime: 60_000,
  });
}

export function useSaveShippingTariff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: AdminShippingTariffInput }) =>
      queryFetch<{ data: AdminShippingTariff }>(
        id ? `/backend/admin/shipping-tariffs/${id}` : "/backend/admin/shipping-tariffs",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SHIPPING_TARIFFS_KEY });
      qc.invalidateQueries({ queryKey: SHIPPING_METHODS_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "shippingMethodsSelectable"] });
    },
  });
}

export function useDeleteShippingTariff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message: string }>(`/backend/admin/shipping-tariffs/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SHIPPING_TARIFFS_KEY });
      qc.invalidateQueries({ queryKey: SHIPPING_METHODS_KEY });
    },
  });
}

/** یک ردیف انبار در پنل ادمین */
export interface AdminWarehouseRow {
  id: number;
  supplier_id: number | null;
  supplier_name: string | null;
  name: string;
  address: string | null;
  city_id: number | null;
  province_id: number | null;
  city_name: string | null;
  latitude: number | null;
  longitude: number | null;
  delivery_radius_km: number | null;
  /** محدودهٔ دقیق پیک (چندضلعی/دایره)؛ null برای انبارهای قدیمی */
  delivery_zone: AdminProductShippingMapZone | null;
  has_coords: boolean;
  is_default: boolean;
  status: number;
}

/** انبارهای یک فروشنده (فقط‌خواندنی برای ادمین) */
export interface AdminSupplierWarehouseOverview {
  id: number;
  name: string;
  is_platform_store: boolean;
  city_id: number | null;
  city_name: string | null;
  ready: boolean;
  warehouses: {
    id: number;
    name: string;
    city_id: number | null;
    city_name: string | null;
    is_default: boolean;
    has_coords: boolean;
  }[];
}

export interface AdminShippingWarehouses {
  platform: AdminWarehouseRow[];
  suppliers: AdminSupplierWarehouseOverview[];
}

export interface AdminWarehousePayload {
  name: string;
  city_id: number | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  delivery_radius_km: number | null;
  delivery_zone: AdminProductShippingMapZone | null;
  is_default: boolean;
}

const ADMIN_WAREHOUSES_KEY = ["admin", "warehouses"] as const;

/**
 * نمای «انبارهای ارسال»: انبار فروشگاه شهر ساختمانی (قابل ویرایش) + انبارهای
 * فروشندگان (فقط‌خواندنی). شهر انبار فروشنده را خودِ فروشنده در پنلش ثبت می‌کند.
 */
export function useAdminShippingWarehouses() {
  return useQuery({
    queryKey: ADMIN_WAREHOUSES_KEY,
    queryFn: () =>
      queryFetch<{ data: AdminShippingWarehouses }>("/backend/admin/shipping-warehouses").then(
        (r) => r.data ?? { platform: [], suppliers: [] }
      ),
    staleTime: 30_000,
  });
}

export function useSaveAdminWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: AdminWarehousePayload }) =>
      queryFetch<{ data: AdminWarehouseRow }>(
        id ? `/backend/admin/warehouses/${id}` : "/backend/admin/warehouses",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: ADMIN_WAREHOUSES_KEY }),
  });
}

export function useDeleteAdminWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message: string }>(`/backend/admin/warehouses/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ADMIN_WAREHOUSES_KEY }),
  });
}

/** گزینهٔ انتخاب تأمین‌کننده در فرم تعرفهٔ اختصاصی */
export interface AdminSupplierOption {
  id: number;
  shop_name: string | null;
}

export function useAdminSupplierOptions() {
  return useQuery({
    queryKey: ["admin", "supplierOptions"] as const,
    queryFn: () =>
      queryFetch<{ data: AdminSupplierOption[] }>(
        // اندپوینت سبک مخصوص انتخابگر تعرفهٔ اختصاصی: همهٔ تأمین‌کننده‌ها (بدون صفحه‌بندی
        // ۱۰۰تایی که فروشنده‌های بعدی را از انتخابگر حذف می‌کرد)
        "/backend/admin/shipping-suppliers"
      ).then((r) => r.data ?? []),
    staleTime: 5 * 60_000,
  });
}

/* ── درخواست‌های استعلام کرایهٔ باربری (فاز ۴) ── */

export type AdminShippingRequestStatus =
  | "pending"
  | "quoted"
  | "accepted"
  | "paid"
  | "expired"
  | "canceled";

export interface AdminShippingRequestPayLink {
  id: number;
  token: string;
  amount: number;
  status: string;
  url: string;
  paid_at: string | null;
}

export interface AdminShippingRequest {
  id: number;
  order_id: number;
  order_number: string | null;
  shipment_id: number;
  supplier_id: number | null;
  supplier_name: string | null;
  shipping_class: string | null;
  shipping_class_label: string | null;
  status: AdminShippingRequestStatus;
  status_label: string;
  status_color: string;
  estimated_cost: number | null;
  quoted_cost: number | null;
  billable_weight: number | null;
  volume_m3: number | null;
  shipping_company: string | null;
  note: string | null;
  admin_note: string | null;
  quoted_at: string | null;
  accepted_at: string | null;
  paid_at: string | null;
  expires_at: string | null;
  is_past_due: boolean;
  is_payable: boolean;
  pay_link: AdminShippingRequestPayLink | null;
  destination: string | null;
  receiver: { name: string | null; phone: string | null; address: string | null } | null;
  created_at: string | null;
}

export interface AdminShippingRequestListResponse {
  data: AdminShippingRequest[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
  counts: Record<string, number>;
}

const SHIPPING_REQUESTS_KEY = ["admin", "shippingRequests"] as const;

export function useAdminShippingRequests(params: {
  status?: AdminShippingRequestStatus | "";
  search?: string;
  page?: number;
}) {
  const status = params.status ?? "";
  const search = params.search?.trim() ?? "";
  const page = params.page ?? 1;
  return useQuery({
    queryKey: [...SHIPPING_REQUESTS_KEY, status, search, page] as const,
    queryFn: () => {
      const query = new URLSearchParams({ page: String(page) });
      if (status) query.set("status", status);
      if (search) query.set("search", search);
      return queryFetch<AdminShippingRequestListResponse>(
        `/backend/admin/shipping-requests?${query.toString()}`
      );
    },
    staleTime: 30_000,
  });
}

export interface QuoteShippingRequestInput {
  id: number;
  quoted_cost: number;
  shipping_company?: string | null;
  note?: string | null;
  admin_note?: string | null;
}

export function useQuoteShippingRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: QuoteShippingRequestInput) =>
      queryFetch<{ message: string; data: AdminShippingRequest }>(
        `/backend/admin/shipping-requests/${id}/quote`,
        {
          method: "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: SHIPPING_REQUESTS_KEY }),
  });
}

export function useCancelShippingRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      queryFetch<{ message: string; data: AdminShippingRequest }>(
        `/backend/admin/shipping-requests/${id}/cancel`,
        {
          method: "POST",
          body: JSON.stringify({ reason: reason ?? "" }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: SHIPPING_REQUESTS_KEY }),
  });
}
