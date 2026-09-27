"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { IranCity, IranProvince } from "@/lib/iran-locations/types";

export type AdminProvincePayload = {
  id?: number;
  name: string;
  en_name?: string | null;
  ar_name?: string | null;
  phone_code?: string | null;
  lat?: string | number | null;
  lon?: string | number | null;
};

export type AdminCityPayload = {
  id?: number;
  province_id: number;
  name: string;
  en_name?: string | null;
  ar_name?: string | null;
  is_county?: boolean;
  lat?: string | number | null;
  lon?: string | number | null;
};

export function useAdminProvinces(search = "") {
  const q = search.trim();
  return useQuery({
    queryKey: [...queryKeys.admin.locations(), "provinces", q] as const,
    queryFn: () => {
      const params = q ? `?q=${encodeURIComponent(q)}` : "";
      return queryFetch<{ data: IranProvince[] }>(
        `/backend/admin/locations/provinces${params}`
      ).then((r) => r.data ?? []);
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

export function useAdminCities(provinceId: number | null, search = "") {
  const q = search.trim();
  return useQuery({
    queryKey: [
      ...queryKeys.admin.locations(),
      "cities",
      provinceId,
      q,
    ] as const,
    queryFn: () => {
      if (provinceId == null) return [];
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      const qs = params.toString();
      return queryFetch<{ data: IranCity[] }>(
        `/backend/admin/locations/provinces/${provinceId}/cities${qs ? `?${qs}` : ""}`
      ).then((r) => r.data ?? []);
    },
    enabled: provinceId != null,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

function invalidateLocations(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.admin.locations() });
}

export function useSaveAdminProvince() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminProvincePayload) => {
      if (payload.id != null) {
        return queryFetch<{ data: IranProvince }>(
          `/backend/admin/locations/provinces/${payload.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
      }
      return queryFetch<{ data: IranProvince }>(
        "/backend/admin/locations/provinces",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
    },
    onSuccess: () => invalidateLocations(qc),
  });
}

export function useDeleteAdminProvince() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/locations/provinces/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateLocations(qc),
  });
}

export function useSaveAdminCity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: AdminCityPayload) => {
      if (payload.id != null) {
        return queryFetch<{ data: IranCity }>(
          `/backend/admin/locations/cities/${payload.id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );
      }
      return queryFetch<{ data: IranCity }>("/backend/admin/locations/cities", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => invalidateLocations(qc),
  });
}

export function useDeleteAdminCity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/locations/cities/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateLocations(qc),
  });
}
