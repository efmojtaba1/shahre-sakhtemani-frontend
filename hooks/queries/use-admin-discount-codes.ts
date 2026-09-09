"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type {
  DiscountCodeTypeDto,
  MockDiscountCode,
} from "@/data/mock-panel-data";

export function useAdminDiscountCodes() {
  return useQuery({
    queryKey: queryKeys.admin.discountCodes(),
    queryFn: () =>
      queryFetch<{ data: MockDiscountCode[] }>("/api/admin/discount-codes").then(
        (r) => r.data ?? []
      ),
    staleTime: 30_000,
  });
}

export function useCreateDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      code: string;
      type: DiscountCodeTypeDto;
      value: number;
      min_order_amount: number;
      max_discount_amount: number | null;
      starts_at: string;
      ends_at: string;
      is_active?: boolean;
    }) => {
      const res = await fetch("/api/admin/discount-codes", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: MockDiscountCode;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "server_error");
      }
      return data.data as MockDiscountCode;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.discountCodes() });
    },
  });
}

export function useUpdateDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: number;
      code?: string;
      type?: DiscountCodeTypeDto;
      value?: number;
      min_order_amount?: number;
      max_discount_amount?: number | null;
      starts_at?: string;
      ends_at?: string;
      is_active?: boolean;
    }) => {
      const res = await fetch(`/api/admin/discount-codes/${id}`, {
        method: "PATCH",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: MockDiscountCode;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "server_error");
      }
      return data.data as MockDiscountCode;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.discountCodes() });
    },
  });
}

export function useDeleteDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/api/admin/discount-codes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.discountCodes() });
    },
  });
}
