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

export function useUpdateSupplierLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      latitude: number;
      longitude: number;
      delivery_radius_km: number;
    }) =>
      queryFetch("/api/supplier/location", {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.settings() });
    },
  });
}
