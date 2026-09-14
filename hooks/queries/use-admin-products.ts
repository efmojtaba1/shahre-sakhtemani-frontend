"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { AdminProductDetail, AdminProductRow } from "@/types/admin-product";

async function fetchProducts(): Promise<AdminProductRow[]> {
  const res = await queryFetch<{ data: AdminProductRow[] }>("/backend/admin/products");
  return res.data ?? [];
}

async function fetchPending(): Promise<AdminProductRow[]> {
  const res = await queryFetch<{ data: AdminProductRow[] }>(
    "/backend/admin/products/pending"
  );
  return res.data ?? [];
}

async function fetchProduct(id: string): Promise<AdminProductDetail | null> {
  const res = await queryFetch<{ data: AdminProductDetail }>(
    `/backend/admin/products/${id}`
  );
  return res.data ?? null;
}

export function useAdminProducts() {
  return useQuery({
    queryKey: queryKeys.admin.products(),
    queryFn: fetchProducts,
    staleTime: 30 * 1000,
  });
}

export function useAdminPendingProducts() {
  return useQuery({
    queryKey: queryKeys.admin.productsPending(),
    queryFn: fetchPending,
    staleTime: 30 * 1000,
  });
}

export function useAdminProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.product(id),
    queryFn: () => fetchProduct(id),
    enabled: !!id,
  });
}

export function useCreateAdminProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      queryFetch("/backend/admin/products", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.productsPending() });
    },
  });
}

export function useUpdateAdminProduct(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      queryFetch(`/backend/admin/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.product(id) });
      qc.invalidateQueries({ queryKey: queryKeys.admin.productsPending() });
      qc.invalidateQueries({ queryKey: queryKeys.shop.products() });
    },
  });
}

export function useToggleAdminProductStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch<{ data: AdminProductRow }>(`/backend/admin/products/${id}/toggle-status`, { method: "POST" }),
    onSuccess: (res, id) => {
      const key = queryKeys.admin.product(String(id));
      const nextStatus: "active" | "inactive" | "pending" | "out_of_stock" =
        res?.data?.status ?? "active";
      // Optimistically update cache
      qc.setQueryData<AdminProductDetail>(key, (old) => {
        if (!old) return old;
        return { ...old, status: nextStatus };
      });
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.productsPending() });
    },
  });
}
