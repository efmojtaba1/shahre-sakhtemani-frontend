"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { MockFlashSale } from "@/data/mock-panel-data";

export function useCreateFlashSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      product_name: string;
      discount_percent: number;
      sale_quantity: number;
      starts_at: string;
      ends_at: string;
      is_active?: boolean;
    }) => {
      const res = await fetch("/api/admin/flash-sales", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: MockFlashSale;
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? data.message ?? "server_error");
      }
      return data.data as MockFlashSale;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.flashSales() });
    },
  });
}

export function useUpdateFlashSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: number;
      discount_percent: number;
      sale_quantity: number;
      starts_at: string;
      ends_at: string;
      is_active?: boolean;
    }) => {
      const res = await fetch(`/api/admin/flash-sales/${id}`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: MockFlashSale;
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? data.message ?? "server_error");
      }
      return data.data as MockFlashSale;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.flashSales() });
    },
  });
}
