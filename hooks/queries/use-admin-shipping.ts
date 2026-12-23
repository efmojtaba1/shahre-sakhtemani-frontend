"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";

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
  /** سرویس شرکت حمل متصل به این روش (اختیاری) */
  is_active: boolean;
  routes_count: number;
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

export interface AdminShippingRoute {
  id: number;
  shipping_method_id: number;
  shipping_method_name: string | null;
  /** null = نرخ پیش‌فرض پلتفرم؛ پرشده = نرخ اختصاصی همان تأمین‌کننده (فاز ۶) */
  supplier_id: number | null;
  supplier_name: string | null;
  from_city_id: number;
  from_city_name: string | null;
  to_city_id: number;
  to_city_name: string | null;
  base_price: number;
  price_per_kg: number;
  free_over_amount: number | null;
  max_weight_limit: number | null;
  estimated_days: number | null;
  /** تعرفه‌های حمل سنگین/فله */
  price_per_km: number;
  price_per_ton: number;
  min_charge: number;
  loading_fee: number;
  floor_fee: number;
}

export type AdminShippingRouteInput = Omit<
  AdminShippingRoute,
  "id" | "shipping_method_name" | "from_city_name" | "to_city_name" | "supplier_name"
>;

const SHIPPING_ROUTES_KEY = ["admin", "shippingRoutes"] as const;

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
      qc.invalidateQueries({ queryKey: SHIPPING_ROUTES_KEY });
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
      qc.invalidateQueries({ queryKey: SHIPPING_ROUTES_KEY });
    },
  });
}

/**
 * روش‌های ارسال قابل انتخاب برای محصول (تب ۵ فرم محصول).
 * منبع: همان shipping_methods واقعی که ShippingService::quote اجرا می‌کند —
 * نه جدول مردهٔ admin_shipping_rules.
 */
export interface SelectableShippingMethod {
  id: number;
  code: string;
  name: string;
  description: string | null;
  type: string | null;
  routes_count: number;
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

export function useAdminShippingRoutes() {
  return useQuery({
    queryKey: SHIPPING_ROUTES_KEY,
    queryFn: () =>
      queryFetch<{ data: AdminShippingRoute[] }>("/backend/admin/shipping-routes").then((r) => r.data),
    // لیست سنگین است (همه مسیرها یکجا)؛ پنج دقیقه تازه بماند تا رفت وآمد بین
    // تب ها درخواست تازه نزند. هر ذخیره/حذف روش یا مسیر همین کش را invalidate می کند.
    staleTime: 5 * 60_000,
  });
}

export function useSaveShippingRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number | null; body: AdminShippingRouteInput }) =>
      queryFetch<{ data: AdminShippingRoute }>(
        id ? `/backend/admin/shipping-routes/${id}` : "/backend/admin/shipping-routes",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: SHIPPING_ROUTES_KEY }),
  });
}

export function useDeleteShippingRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message: string }>(`/backend/admin/shipping-routes/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: SHIPPING_ROUTES_KEY }),
  });
}

export interface AdminSupplierOrigin {
  id: number;
  shop_name: string | null;
  city_id: number | null;
  /** اطلاعات نمایشی تامین‌کننده در فهرست شهر انبار (از همان پاسخ /admin/suppliers) */
  full_name?: string | null;
  mobile?: string | null;
  province?: string | null;
  status?: { id: number; label: string; color?: string } | null;
  status_key?: string | null;
}

/** لیست تامین‌کنندگان با شهر انبار — جستجو روی سرور (نام فروشگاه/موبایل/نام/ایمیل) */
export function useAdminSupplierOrigins(page: number, search = "") {
  const term = search.trim();
  return useQuery({
    queryKey: ["admin", "supplierOrigins", page, term] as const,
    queryFn: () => {
      const query = new URLSearchParams({ page: String(page) });
      if (term) query.set("search", term);
      return queryFetch<{
        data: AdminSupplierOrigin[];
        meta: { current_page: number; last_page: number };
      }>(`/backend/admin/suppliers?${query.toString()}`);
    },
  });
}

export function useUpdateSupplierCity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ supplierId, cityId }: { supplierId: number; cityId: number }) =>
      queryFetch<{ message: string }>(`/backend/admin/suppliers/${supplierId}/city`, {
        method: "PATCH",
        body: JSON.stringify({ city_id: cityId }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "supplierOrigins"] }),
  });
}

/** گزینهٔ انتخاب تأمین‌کننده در فرم نرخ اختصاصی مسیر ارسال */
export interface AdminSupplierOption {
  id: number;
  shop_name: string | null;
}

export function useAdminSupplierOptions() {
  return useQuery({
    queryKey: ["admin", "supplierOptions"] as const,
    queryFn: () =>
      queryFetch<{ data: AdminSupplierOption[] }>(
        // اندپوینت سبک مخصوص انتخابگر نرخ اختصاصی: همهٔ تأمین‌کننده‌ها (بدون صفحه‌بندی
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
