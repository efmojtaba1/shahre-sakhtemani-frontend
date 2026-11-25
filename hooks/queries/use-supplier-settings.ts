"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  MOCK_SUPPLIER_SETTINGS,
  type SupplierSettings,
} from "@/data/mock-panel-data";

async function fetchSettings(): Promise<SupplierSettings> {
  try {
    const data = await queryFetch<{ data: SupplierSettings }>(
      "/api/supplier/settings"
    );
    return data.data ?? MOCK_SUPPLIER_SETTINGS;
  } catch {
    return MOCK_SUPPLIER_SETTINGS;
  }
}

export function useSupplierSettings() {
  return useQuery({
    queryKey: queryKeys.supplier.settings(),
    queryFn: fetchSettings,
    staleTime: 60 * 1000,
  });
}

export function useUpdateSupplierSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<SupplierSettings>) =>
      queryFetch("/api/supplier/settings", {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.settings() });
    },
  });
}

export interface SupplierLocation {
  latitude: number | null;
  longitude: number | null;
  address: string | null;
  delivery_radius_km: number | null;
  city_id: number | null;
  city_name: string | null;
}

export function useSupplierLocation() {
  return useQuery({
    queryKey: [...queryKeys.supplier.settings(), "location"] as const,
    queryFn: async (): Promise<SupplierLocation> => {
      const res = await queryFetch<SupplierLocation>("/api/supplier/location");
      return res;
    },
    staleTime: 60 * 1000,
  });
}

/**
 * ذخیرهٔ موقعیت/انبار فروشنده.
 *
 * نکته: بک‌اند `POST /supplier/location` است (نه PATCH) و کلیدها lat/lng هستند
 * — نسخهٔ قبلی این هوک PATCH با latitude/longitude می‌فرستاد و همیشه ۴۰۵/۴۲۲
 * می‌گرفت. بک‌اند حالا هر دو شکل را می‌پذیرد، ولی این‌جا شکل درست را می‌فرستیم.
 */
export function useUpdateSupplierLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      latitude: number;
      longitude: number;
      address?: string;
      delivery_radius_km?: number | null;
      city_id?: number | null;
    }) =>
      queryFetch("/api/supplier/location", {
        method: "POST",
        body: JSON.stringify({
          lat: body.latitude,
          lng: body.longitude,
          address: body.address ?? undefined,
          delivery_radius_km: body.delivery_radius_km ?? undefined,
          city_id: body.city_id ?? undefined,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.settings() });
    },
  });
}
