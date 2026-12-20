"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";

/** یک سرویس شرکت حمل (پیک، وانت، پست، باربری…) */
export interface AdminCarrierService {
  id: number;
  carrier_account_id: number;
  carrier_code: string | null;
  code: string;
  name: string;
  type: string | null;
  type_label: string | null;
  coverage: string | null;
  coverage_label: string | null;
  max_weight_kg: number | null;
  max_length_cm: number | null;
  supports_cod: boolean;
  supports_insurance: boolean;
  supports_pickup: boolean;
  supports_label: boolean;
  base_fee: number;
  price_per_kg: number;
  priority: number;
  is_active: boolean;
  settings: Record<string, unknown>;
}

/** حساب شرکت حمل + سرویس‌هایش. اعتبارنامه‌ها هرگز برنمی‌گردند؛ فقط نام کلیدها. */
export interface AdminCarrierAccount {
  id: number;
  code: string;
  name: string;
  is_active: boolean;
  sandbox: boolean;
  credential_keys: string[];
  settings: Record<string, unknown>;
  services: AdminCarrierService[];
}

export interface AdminCarrierAccountInput {
  code: string;
  name: string;
  is_active?: boolean;
  sandbox?: boolean;
  credentials?: Record<string, unknown> | null;
  settings?: Record<string, unknown> | null;
}

export interface AdminCarrierServiceInput {
  carrier_account_id: number;
  code: string;
  name: string;
  type: string;
  coverage?: string;
  max_weight_kg?: number | null;
  max_length_cm?: number | null;
  supports_cod?: boolean;
  supports_insurance?: boolean;
  supports_pickup?: boolean;
  supports_label?: boolean;
  base_fee?: number;
  price_per_kg?: number;
  priority?: number;
  is_active?: boolean;
  settings?: Record<string, unknown> | null;
}

const CARRIERS_KEY = ["admin", "carriers"] as const;

export function useAdminCarriers() {
  return useQuery({
    queryKey: CARRIERS_KEY,
    queryFn: () =>
      queryFetch<{
        data: AdminCarrierAccount[];
        types: { value: string; label: string; hint?: string }[];
        coverages: { value: string; label: string }[];
      }>("/backend/admin/carriers").then((r) => ({
        accounts: r.data ?? [],
        types: r.types ?? [],
        coverages: r.coverages ?? [],
      })),
    staleTime: 60_000,
  });
}

/** همهٔ سرویس‌ها برای لیست‌های انتخاب (فرم روش ارسال، مانیفست…) */
export function useCarrierServices() {
  const { data, ...rest } = useAdminCarriers();
  const services = (data?.accounts ?? []).flatMap((account) =>
    account.services.map((service) => ({
      ...service,
      account_name: account.name,
      account_active: account.is_active,
    }))
  );
  return { data: services, accounts: data?.accounts ?? [], ...rest };
}

function invalidateCarriers(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: CARRIERS_KEY });
  qc.invalidateQueries({ queryKey: ["admin", "shippingMethods"] });
}

export function useSaveCarrierAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: AdminCarrierAccountInput }) =>
      queryFetch<{ data: AdminCarrierAccount }>(
        id ? `/backend/admin/carriers/accounts/${id}` : "/backend/admin/carriers/accounts",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => invalidateCarriers(qc),
  });
}

export function useDeleteCarrierAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message: string }>(`/backend/admin/carriers/accounts/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => invalidateCarriers(qc),
  });
}

export function useSaveCarrierService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: AdminCarrierServiceInput }) =>
      queryFetch<{ data: AdminCarrierService }>(
        id ? `/backend/admin/carriers/services/${id}` : "/backend/admin/carriers/services",
        {
          method: id ? "PATCH" : "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => invalidateCarriers(qc),
  });
}

export function useDeleteCarrierService() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message: string }>(`/backend/admin/carriers/services/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => invalidateCarriers(qc),
  });
}

/* ───────────────────────── مانیفست تحویل به شرکت حمل ───────────────────────── */

export interface AdminManifest {
  id: number;
  number: string;
  carrier_account_id: number;
  carrier_name: string | null;
  status: string;
  status_label: string | null;
  shipment_count: number;
  total_weight_kg: number;
  closed_at: string | null;
  handed_over_at: string | null;
  shipments?: {
    id: number;
    tracking_code: string | null;
    status: string | null;
    status_label: string | null;
  }[];
}

export interface AdminManifestStatusOption {
  value: string;
  label: string;
}

const MANIFESTS_KEY = ["admin", "manifests"] as const;

export function useAdminManifests() {
  return useQuery({
    queryKey: MANIFESTS_KEY,
    queryFn: () =>
      queryFetch<{ data: AdminManifest[]; statuses: AdminManifestStatusOption[] }>(
        "/backend/admin/manifests"
      ).then((r) => ({ manifests: r.data ?? [], statuses: r.statuses ?? [] })),
    staleTime: 30_000,
  });
}

export function useCreateManifest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { carrier_account_id: number; shipment_ids: number[] }) =>
      queryFetch<{ data: AdminManifest }>("/backend/admin/manifests", {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: MANIFESTS_KEY }),
  });
}

export function useManifestAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: "close" | "handover" | "cancel" }) =>
      queryFetch<{ data: AdminManifest }>(`/backend/admin/manifests/${id}/${action}`, {
        method: "POST",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: MANIFESTS_KEY }),
  });
}

/* ───────────────────────── درخواست حمل سنگین/فله ───────────────────────── */

export interface AdminFreightRequest {
  id: number;
  order_id: number;
  order_number?: string | null;
  shipment_id: number | null;
  origin_city?: string | null;
  destination_city?: string | null;
  weight_kg: number;
  volume_m3: number;
  vehicle_type: string | null;
  status: string;
  status_label: string | null;
  quoted_price: number | null;
  carrier_name: string | null;
  waybill_number: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  is_postpaid: boolean;
  notes: string | null;
  created_at?: string | null;
}

export type AdminFreightAction =
  | "quote"
  | "confirm"
  | "assign"
  | "in_transit"
  | "delivered"
  | "cancel";

export interface AdminFreightTransitionInput {
  action: AdminFreightAction;
  quoted_price?: number | null;
  carrier_name?: string | null;
  waybill_number?: string | null;
  driver_name?: string | null;
  driver_phone?: string | null;
  is_postpaid?: boolean | null;
}

const FREIGHT_KEY = ["admin", "freightRequests"] as const;

export function useAdminFreightRequests() {
  return useQuery({
    queryKey: FREIGHT_KEY,
    queryFn: () =>
      queryFetch<{ data: AdminFreightRequest[]; statuses: AdminManifestStatusOption[] }>(
        "/backend/admin/freight-requests"
      ).then((r) => ({ requests: r.data ?? [], statuses: r.statuses ?? [] })),
    staleTime: 30_000,
  });
}

export function useCreateFreightRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      order_id: number;
      shipment_id?: number | null;
      origin_city_id?: number | null;
      destination_city_id?: number | null;
      weight_kg: number;
      volume_m3?: number | null;
      vehicle_type?: string | null;
      is_postpaid?: boolean;
      notes?: string | null;
    }) =>
      queryFetch<{ data: AdminFreightRequest }>("/backend/admin/freight-requests", {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: FREIGHT_KEY }),
  });
}

export function useFreightTransition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: AdminFreightTransitionInput }) =>
      queryFetch<{ data: AdminFreightRequest }>(
        `/backend/admin/freight-requests/${id}/transition`,
        {
          method: "POST",
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: () => qc.invalidateQueries({ queryKey: FREIGHT_KEY }),
  });
}

/* ───────────────────────── بوکینگ و رهگیری مرسوله ───────────────────────── */

export interface BookShipmentInput {
  carrier_service_id?: number | null;
  quoted_price?: number | null;
  is_cod?: boolean;
  cod_amount?: number | null;
  delivery_floor?: number | null;
  has_elevator?: boolean;
  needs_crane?: boolean;
}

export interface CarrierBookingResult {
  id: number;
  status: string;
  status_label: string | null;
  carrier_status: string | null;
  tracking_code: string | null;
  external_id: string | null;
  booked_at: string | null;
  booking_error: string | null;
}

export function useBookShipment() {
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: BookShipmentInput }) =>
      queryFetch<{ data: CarrierBookingResult }>(`/backend/admin/shipments/${id}/book`, {
        method: "POST",
        body: JSON.stringify(body),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
  });
}

export function useCancelCarrierBooking() {
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ message: string }>(`/backend/admin/shipments/${id}/cancel-carrier`, {
        method: "POST",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
  });
}

export function useRefreshShipmentTracking() {
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ data: CarrierBookingResult }>(
        `/backend/admin/shipments/${id}/refresh-tracking`,
        { method: "POST", timeoutMs: ADMIN_WRITE_TIMEOUT_MS }
      ),
  });
}
