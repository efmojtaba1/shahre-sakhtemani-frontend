"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";

/** یک سند تحویل بار به باربری (مانیفست) */
export interface AdminManifest {
  id: number;
  number: string;
  carrier_name: string;
  tracking_number: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  shipment_count: number;
  total_weight_kg: number;
  total_cost: number;
  note: string | null;
  creator_name: string | null;
  handed_over_at: string | null;
  created_at: string | null;
}

/** یک مرسولهٔ آمادهٔ تحویل به باربری */
export interface AdminReadyShipment {
  shipment_id: number;
  tracking_code: string | null;
  order_number: string | null;
  receiver_name: string | null;
  receiver_phone: string | null;
  shipping_city: string | null;
  origin_city: string | null;
  shipping_method: string | null;
  shipping_method_type: string | null;
  shipping_class: string | null;
  status: string | null;
  status_label: string | null;
  weight_kg: number;
  shipping_cost: number;
  created_at: string | null;
}

/** مرسوله داخل یک سند (برای برگهٔ چاپ) */
export interface AdminManifestShipment extends AdminReadyShipment {
  weight_kg: number;
  cost: number;
}

export interface AdminManifestDetail extends AdminManifest {
  shipments: AdminManifestShipment[];
}

/** آمار گروه‌های فیلتر فرم ارسال گروهی */
export interface AdminReadyFacets {
  total: number;
  shipping_classes: Record<string, number>;
  method_types: Record<string, number>;
  statuses: Record<string, number>;
  /** کل مرسوله‌های سامانه در برابر مرسوله‌های فروشگاه خودی — برای توضیح لیست خالی */
  pipeline?: { all: number; platform: number };
}

export interface AdminListMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const MANIFESTS_KEY = ["admin", "manifests"] as const;
const READY_KEY = ["admin", "manifests", "ready"] as const;

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function useAdminManifests(params: { page?: number; search?: string; carrier?: string }) {
  const page = params.page ?? 1;
  const search = params.search?.trim() ?? "";
  const carrier = params.carrier?.trim() ?? "";

  return useQuery({
    queryKey: [...MANIFESTS_KEY, page, search, carrier] as const,
    queryFn: () =>
      queryFetch<{
        data: AdminManifest[];
        meta: AdminListMeta;
        carriers: string[];
      }>(`/backend/admin/manifests${buildQuery({ page, search, carrier })}`),
    staleTime: 30_000,
  });
}

export interface AdminReadyFilters {
  search?: string;
  city_id?: number | null;
  status?: string;
  shipping_class?: string;
  method_type?: string;
}

export function useReadyShipments(params: AdminReadyFilters & { page?: number }) {
  const page = params.page ?? 1;
  const search = params.search?.trim() ?? "";

  return useQuery({
    queryKey: [
      ...READY_KEY,
      page,
      search,
      params.city_id ?? null,
      params.status ?? "",
      params.shipping_class ?? "",
      params.method_type ?? "",
    ] as const,
    queryFn: () =>
      queryFetch<{
        data: AdminReadyShipment[];
        meta: AdminListMeta;
        summary: { shipment_count: number; total_weight_kg: number };
        facets: AdminReadyFacets;
      }>(`/backend/admin/manifests/ready${buildQuery({
        page,
        search,
        city_id: params.city_id ?? undefined,
        status: params.status,
        shipping_class: params.shipping_class,
        method_type: params.method_type,
      })}`),
    staleTime: 15_000,
  });
}

/**
 * مرسوله‌های آماده برای یک بارکد/شماره سفارش (اسکن) — مستقل از فیلترهای صفحه.
 */
export async function fetchReadyBySearch(search: string): Promise<AdminReadyShipment[]> {
  const result = await queryFetch<{ data: AdminReadyShipment[] }>(
    `/backend/admin/manifests/ready${buildQuery({ search: search.trim(), per_page: 200 })}`
  );

  return result.data;
}

export function useAdminManifestDetail(id: number | null) {
  return useQuery({
    queryKey: [...MANIFESTS_KEY, "detail", id] as const,
    enabled: id !== null,
    queryFn: () =>
      queryFetch<{ data: AdminManifestDetail }>(`/backend/admin/manifests/${id}`),
    staleTime: 30_000,
  });
}

export interface HandoverManifestInput {
  shipment_ids?: number[];
  /** به جای شناسه‌ها: همهٔ نتایج همین فیلترها (سمت سرور بازحل می‌شود) */
  select_all?: boolean;
  filters?: AdminReadyFilters;
  carrier_name: string;
  tracking_number?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  /** مبلغ دستی طلب پیک برای هر مرسوله (تومان)؛ خالی = محاسبه از کرایه */
  courier_fee_override?: number | null;
  /** دلیل تغییر دستی مبلغ */
  courier_fee_note?: string | null;
  note?: string | null;
}

export interface HandoverManifestResult {
  message: string;
  data: AdminManifest;
  /** برای هر فروشنده یک سند جدا */
  manifests?: AdminManifest[];
  skipped: { shipment_id: number; reason: string }[];
}

export function useHandoverManifest() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (body: HandoverManifestInput) =>
      queryFetch<HandoverManifestResult>("/backend/admin/manifests", {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MANIFESTS_KEY });
      qc.invalidateQueries({ queryKey: READY_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "shipments"] });
    },
  });
}

export interface PackShipmentsResult {
  message: string;
  packed: number;
  skipped: { shipment_id: number; reason: string }[];
}

/** بسته‌بندی گروهی مرسوله‌های انتخاب‌شده (دروازهٔ تحویل به باربری). */
export function usePackShipments() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (body: { shipment_ids?: number[]; select_all?: boolean; filters?: AdminReadyFilters }) =>
      queryFetch<PackShipmentsResult>("/backend/admin/manifests/pack", {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: READY_KEY });
      qc.invalidateQueries({ queryKey: ["admin", "shipments"] });
    },
  });
}

/* ── طلب پیک/راننده ─────────────────────────────────────────────── */

/** یک ردیف گزارش طلب پیک/راننده */
export interface AdminCourierRow {
  user_id: number;
  name: string | null;
  phone: string;
  shipments: number;
  credited_total: number;
  pending_total: number;
  reversed_total: number;
  earned_total: number;
  wallet_balance: number;
  withdrawable_balance: number;
}

/** یک ردیف صورت طلب */
export interface AdminCourierEarning {
  id: number;
  type: string | null;
  amount: number;
  status: "pending" | "released" | "reversed" | "reversal";
  description: string | null;
  manifest_number: string | null;
  manifest_id: number | null;
  shipment_id: number | null;
  payer: string | null;
  shortfall: number | null;
  created_at: string | null;
}

export interface AdminCourierEarnings {
  courier: { id: number; name: string | null; phone: string };
  summary: {
    assigned: number;
    credited_total: number;
    pending_total: number;
    reversed_total: number;
    earned_total: number;
    wallet_balance: number;
    withdrawable_balance: number;
    pending_withdrawal: number;
  };
  earnings: AdminCourierEarning[];
}

/** گزارش طلب همهٔ پیک/راننده ها (جستجو روی نام یا شماره) */
export function useAdminCouriers(search: string) {
  const term = search.trim();

  return useQuery({
    queryKey: ["admin", "couriers", term] as const,
    queryFn: () =>
      queryFetch<{ data: AdminCourierRow[] }>(`/backend/admin/couriers${buildQuery({ search: term })}`),
    staleTime: 30_000,
  });
}

/** صورت طلب یک پیک/راننده */
export function useAdminCourierEarnings(userId: number | null) {
  return useQuery({
    queryKey: ["admin", "couriers", userId, "earnings"] as const,
    enabled: userId !== null,
    queryFn: () =>
      queryFetch<{ data: AdminCourierEarnings }>(`/backend/admin/couriers/${userId}/earnings`),
    staleTime: 30_000,
  });
}
