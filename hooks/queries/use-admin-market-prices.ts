"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";

export interface AdminMarketPriceRow {
  id?: number;
  product: string;
  unit?: string;
  low?: number;
  high?: number;
  avg?: number;
  our_price?: number;
  trend?: "up" | "down" | "flat";
  price_date?: string;
}

async function fetchMarketPrices(): Promise<AdminMarketPriceRow[]> {
  try {
    const res = await queryFetch<Record<string, unknown>>(
      "/backend/admin/market-prices"
    );
    const payload = res?.data;
    if (Array.isArray(payload)) return payload as AdminMarketPriceRow[];
    if (payload && typeof payload === "object") {
      const inner = (payload as { data?: unknown }).data;
      if (Array.isArray(inner)) return inner as AdminMarketPriceRow[];
    }
    return [];
  } catch {
    return [];
  }
}

export function useAdminMarketPrices() {
  return useQuery({
    queryKey: queryKeys.admin.marketPrices(),
    queryFn: fetchMarketPrices,
    staleTime: 60 * 1000,
  });
}

export function useCreateMarketPrice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<AdminMarketPriceRow>) =>
      queryFetch("/backend/admin/market-prices", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.marketPrices() });
    },
  });
}

export function useUpdateMarketPrice(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<AdminMarketPriceRow>) =>
      queryFetch(`/backend/admin/market-prices/${id}`, {
        method: "PUT",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.marketPrices() });
    },
  });
}

export interface AdminMarketPriceProductOption {
  id: number;
  name: string;
  unit_options: string[];
}

export function useMarketPriceProductSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["admin", "marketPriceProducts", term] as const,
    queryFn: ({ signal }) =>
      queryFetch<{ data: AdminMarketPriceProductOption[] }>(
        `/backend/admin/market-prices/products?q=${encodeURIComponent(term)}`,
        { signal }
      ).then((res) => res.data ?? []),
    enabled: term.length > 0,
    staleTime: 30 * 1000,
    placeholderData: (previousData) => previousData,
  });
}
