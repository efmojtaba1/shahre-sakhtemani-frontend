"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { fetchAllPages } from "@/lib/query/fetch-all";
import { queryFetch } from "@/lib/query/fetcher";
import type { AdminProductDetail, AdminProductRow } from "@/types/admin-product";

async function fetchProducts(signal?: AbortSignal): Promise<AdminProductRow[]> {
  const rows = await fetchAllPages<AdminProductRow>("/backend/admin/products", {
    perPage: 100,
    signal,
  });
  return rows.map(normalizeAdminProduct);
}

/** پاسخ واقعی بک‌اند فیلدهای تخت ندارد — از price_summary/is_active/variations بساز */
function normalizeAdminProduct<T extends AdminProductRow>(p: T): T {
  const raw = p as T & Record<string, unknown>;
  const ps = raw.price_summary as
    | { currency_toman?: { min_price?: number }; total_quantity?: number }
    | undefined;
  const vars = raw.variations as
    | Array<{ sku?: string; price?: number; final_price?: number; quantity?: number }>
    | undefined;
  const out: Record<string, unknown> = { ...raw };
  if (out.price == null) out.price = ps?.currency_toman?.min_price ?? vars?.[0]?.final_price ?? vars?.[0]?.price ?? 0;
  if (out.stock == null) out.stock = ps?.total_quantity ?? vars?.reduce((s, v) => s + (v.quantity ?? 0), 0) ?? 0;
  if (out.sku == null) out.sku = vars?.[0]?.sku ?? "";
  if (out.status == null) out.status = raw.is_active === false ? "inactive" : "active";
  if (out.category_id == null && raw.category) {
    out.category_id = (raw.category as { id?: number }).id ?? null;
  }
  return out as T;
}

async function fetchPending(signal?: AbortSignal): Promise<AdminProductRow[]> {
  const rows = await fetchAllPages<AdminProductRow>(
    "/backend/admin/products/pending",
    { perPage: 100, signal }
  );
  return rows.map(normalizeAdminProduct);
}

async function fetchProduct(id: string): Promise<AdminProductDetail | null> {
  const res = await queryFetch<{ data: AdminProductDetail }>(
    `/backend/admin/products/${id}`
  );
  return res.data ? normalizeAdminProduct(res.data) : null;
}

export function useAdminProducts() {
  return useQuery({
    queryKey: queryKeys.admin.products(),
    queryFn: ({ signal }) => fetchProducts(signal),
    staleTime: 30 * 1000,
  });
}

export function useAdminPendingProducts() {
  return useQuery({
    queryKey: queryKeys.admin.productsPending(),
    queryFn: ({ signal }) => fetchPending(signal),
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
      // بک‌اند is_active را برمی‌گرداند، نه status — نرمالایز می‌کنیم
      const raw = res as unknown as { is_active?: boolean };
      const nextStatus: "active" | "inactive" | "pending" | "out_of_stock" =
        raw.is_active === false
          ? "inactive"
          : raw.is_active === true
            ? "active"
            : (res?.data?.status ?? "active");
      // Optimistically update cache
      qc.setQueryData<AdminProductDetail>(key, (old) => {
        if (!old) return old;
        return { ...old, status: nextStatus, is_active: nextStatus === "active" };
      });
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.productsPending() });
    },
  });
}

export function useApproveAdminProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/products/${id}/approve`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.productsPending() });
      qc.invalidateQueries({ queryKey: queryKeys.shop.products() });
    },
  });
}

export function useRejectAdminProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reasons }: { id: number; reasons: string[] }) =>
      queryFetch(`/backend/admin/products/${id}/reject`, {
        method: "POST",
        body: JSON.stringify({ reasons }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.products() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.productsPending() });
    },
  });
}
