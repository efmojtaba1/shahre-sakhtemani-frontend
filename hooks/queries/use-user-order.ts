"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { OrderDetailDto } from "@/types/order";

export function useUserOrder(orderNumber: string) {
  return useQuery({
    queryKey: queryKeys.user.order(orderNumber),
    queryFn: async () => {
      const res = await queryFetch<{ data: OrderDetailDto }>(
        `/api/user/orders/${encodeURIComponent(orderNumber)}`
      );
      return res.data ?? null;
    },
    enabled: !!orderNumber,
  });
}

export function useConfirmOrderDelivery(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (confirmationCode: string) =>
      queryFetch(`/api/user/orders/${encodeURIComponent(orderNumber)}`, {
        method: "POST",
        body: JSON.stringify({ confirmation_code: confirmationCode }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.user.order(orderNumber) });
      qc.invalidateQueries({ queryKey: queryKeys.user.orders() });
    },
  });
}
