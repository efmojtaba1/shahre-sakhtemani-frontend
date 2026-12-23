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
  supplier_id: number | null;
  supplier_name: string | null;
  origin_city: string | null;
  shipping_method: string | null;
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

export function useReadyShipments(params: {
  page?: number;
  search?: string;
  supplier_id?: number | null;
  city_id?: number | null;
  status?: string;
}) {
  const page = params.page ?? 1;
  const search = params.search?.trim() ?? "";

  return useQuery({
    queryKey: [
      ...READY_KEY,
      page,
      search,
      params.supplier_id ?? null,
      params.city_id ?? null,
      params.status ?? "",
    ] as const,
    queryFn: () =>
      queryFetch<{
        data: AdminReadyShipment[];
        meta: AdminListMeta;
        summary: { shipment_count: number; total_weight_kg: number };
      }>(`/backend/admin/manifests/ready${buildQuery({
        page,
        search,
        supplier_id: params.supplier_id ?? undefined,
        city_id: params.city_id ?? undefined,
        status: params.status,
      })}`),
    staleTime: 15_000,
  });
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
  shipment_ids: number[];
  carrier_name: string;
  tracking_number?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  note?: string | null;
}

export interface HandoverManifestResult {
  message: string;
  data: AdminManifest;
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
