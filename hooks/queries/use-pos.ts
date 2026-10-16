"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { ADMIN_WRITE_TIMEOUT_MS } from "@/lib/query/fetcher";
import type {
  PosSearchProduct,
  PosOrder,
  PosCreateSalePayload,
  PosPaymentMethod,
} from "@/types/pos";

interface PaginatedPosOrders {
  data: PosOrder[];
  meta?: { current_page: number; last_page: number; total: number };
}

export async function fetchPosProducts(q: string): Promise<PosSearchProduct[]> {
  if (!q.trim()) return [];
  const res = await queryFetch<{ data: PosSearchProduct[] }>(
    `/backend/admin/pos/products?q=${encodeURIComponent(q.trim())}`
  );
  return res.data ?? [];
}

/** جستجوی محصولات برای صندوق فروش (بارکد / SKU / نام) */
export function usePosProductSearch(q: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.posProducts(q),
    queryFn: () => fetchPosProducts(q),
    enabled: enabled && q.trim().length > 0,
    staleTime: 15 * 1000,
  });
}

async function fetchPosOrders(
  params?: Record<string, unknown>
): Promise<PaginatedPosOrders> {
  const qs = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    });
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return queryFetch<PaginatedPosOrders>(`/backend/admin/pos/orders${suffix}`);
}

/** لیست فاکتورهای حضوری */
export function usePosOrders(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: queryKeys.admin.posOrders(params),
    queryFn: () => fetchPosOrders(params),
    staleTime: 20 * 1000,
  });
}

async function fetchPosOrder(id: number | string): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder }>(
    `/backend/admin/pos/orders/${id}`
  );
  return res.data;
}

/** جزئیات یک فاکتور حضوری */
export function usePosOrder(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.admin.posOrder(id ?? 0),
    queryFn: () => fetchPosOrder(id as number | string),
    enabled: id !== null && id !== undefined,
    staleTime: 10 * 1000,
  });
}

async function createPosSale(
  payload: PosCreateSalePayload
): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    "/backend/admin/pos/orders",
    {
      method: "POST",
      body: JSON.stringify(payload),
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

/** ثبت فروش حضوری */
export function useCreatePosSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPosSale,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
    },
  });
}

async function addPosPayment({
  orderId,
  method,
  amount,
  reference,
}: {
  orderId: number | string;
  method: PosPaymentMethod;
  amount: number;
  reference?: string;
}): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    `/backend/admin/pos/orders/${orderId}/payments`,
    {
      method: "POST",
      body: JSON.stringify({ method, amount, reference }),
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

/** افزودن پرداخت به یک فاکتور حضوری (تسویه نسیه) */
export function useAddPosPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addPosPayment,
    onSuccess: (_data, { orderId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posOrder(orderId) });
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
    },
  });
}

async function cancelPosSale(orderId: number | string): Promise<PosOrder> {
  const res = await queryFetch<{ data: PosOrder; message?: string }>(
    `/backend/admin/pos/orders/${orderId}/cancel`,
    {
      method: "POST",
      timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
    }
  );
  return res.data;
}

/** ابطال فاکتور حضوری + برگشت موجودی */
export function useCancelPosSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: cancelPosSale,
    onSuccess: (_data, orderId) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posOrder(orderId) });
      qc.invalidateQueries({ queryKey: ["admin", "pos"] });
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
    },
  });
}
