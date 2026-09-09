"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { MOCK_SUPPLIER_ORDERS, type MockOrderRow } from "@/data/mock-panel-data";

async function fetchSupplierOrders(): Promise<MockOrderRow[]> {
  try {
    const data = await queryFetch<{ data: MockOrderRow[] }>(
      "/api/supplier/orders"
    );
    return data.data?.length ? data.data : MOCK_SUPPLIER_ORDERS;
  } catch {
    return MOCK_SUPPLIER_ORDERS;
  }
}

export function useSupplierOrders() {
  return useQuery({
    queryKey: queryKeys.supplier.orders(),
    queryFn: fetchSupplierOrders,
    staleTime: 30 * 1000,
  });
}

export function useMarkOrderShipped() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      orderId,
      trackingCode,
    }: {
      orderId: number;
      trackingCode: string;
    }) =>
      queryFetch(`/api/supplier/orders/${orderId}/ship`, {
        method: "POST",
        body: JSON.stringify({ tracking_code: trackingCode }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.orders() });
    },
  });
}
