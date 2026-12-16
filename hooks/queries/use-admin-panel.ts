"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import type { AdminDashboardData } from "@/types/api";
import type { AdminOrderDetail } from "@/types/admin-order";
import type { MockAdminOrder, MockShipment } from "@/data/mock-panel-data";

/** نتیجهٔ موفق ارسال یک سفارش در ارسال گروهی */
export interface BulkShipResult {
  id: number;
  order_number: string;
  barcode?: string | null;
  status: string;
  tracking_code: string;
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: queryKeys.admin.dashboard(),
    queryFn: async () => {
      const res = await queryFetch<{ data: AdminDashboardData }>(
        "/backend/admin/dashboard"
      );
      return res.data;
    },
    staleTime: 60 * 1000,
  });
}

export function useAdminOrders() {
  return useQuery({
    queryKey: queryKeys.admin.orders(),
    queryFn: async () => {
      const res = await queryFetch<{ data: MockAdminOrder[] }>(
        "/backend/admin/orders"
      );
      return res.data ?? [];
    },
    staleTime: 30 * 1000,
  });
}

export function useAdminOrder(orderNumber: string) {
  return useQuery({
    queryKey: queryKeys.admin.order(orderNumber),
    queryFn: () =>
      queryFetch<{ data: AdminOrderDetail }>(
        `/backend/admin/orders/${encodeURIComponent(orderNumber)}`
      ).then((r) => r.data ?? null),
    enabled: !!orderNumber,
  });
}

export function useUpdateAdminOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      status,
      trackingCode,
      comment,
    }: {
      orderId: number;
      status: string;
      trackingCode?: string;
      comment?: string;
    }) =>
      queryFetch(`/backend/admin/orders/by-id/${orderId}/status`, {
        method: "POST",
        body: JSON.stringify({
          status,
          ...(trackingCode ? { tracking_code: trackingCode } : {}),
          ...(comment ? { comment } : {}),
        }),
      }),
    onSuccess: (_data, { orderId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.shipments() });
      const order = qc
        .getQueryData<MockAdminOrder[]>(queryKeys.admin.orders())
        ?.find((o) => o.id === orderId);
      if (order?.order_number) {
        qc.invalidateQueries({
          queryKey: queryKeys.admin.order(order.order_number),
        });
      }
    },
  });
}

/**
 * ارسال گروهی — یک سفارش را با کد رهگیری پستی ارسال می‌کند.
 * بدنه: { order_code, tracking_code }
 */
export function useBulkShipOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderCode, trackingCode }: { orderCode: string; trackingCode: string }) =>
      queryFetch<{ data: BulkShipResult }>("/backend/admin/orders/bulk-ship", {
        method: "POST",
        body: JSON.stringify({ order_code: orderCode, tracking_code: trackingCode }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.orders() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.shipments() });
    },
  });
}

export function useAdminShipments() {
  return useQuery({
    queryKey: queryKeys.admin.shipments(),
    queryFn: async () => {
      const res = await queryFetch<{ data: MockShipment[] }>(
        "/backend/admin/shipments"
      );
      return res.data ?? [];
    },
    staleTime: 30 * 1000,
  });
}

export function useAdminCatalog<T>(key: readonly string[], path: string) {
  return useQuery({
    queryKey: key,
    queryFn: async () => {
      try {
        const res = await queryFetch<Record<string, unknown>>(path);
        const payload = res?.data;

        // حالت ۱: data مستقیماً یک آرایه است
        if (Array.isArray(payload)) return payload as T[];

        // حالت ۲: صفحه‌بندی لاراول — data.data و data.current_page
        if (payload && typeof payload === "object") {
          const inner = (payload as { data?: unknown }).data;
          if (Array.isArray(inner)) return inner as T[];
          // حالت ۳: { status, data: { data: [...] } }
          const nested = (payload as { data?: { data?: unknown } }).data;
          if (nested && typeof nested === "object") {
            const inner2 = (nested as { data?: unknown }).data;
            if (Array.isArray(inner2)) return inner2 as T[];
          }
        }
        return [];
      } catch (e) {
        console.error("[useAdminCatalog] fetch failed:", path, e);
        return [];
      }
    },
    staleTime: 60 * 1000,
  });
}
