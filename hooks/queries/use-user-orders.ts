"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { MOCK_USER_ORDERS, type MockOrderRow } from "@/data/mock-panel-data";

/**
 * سفارشات مشتری
 */
export function useUserOrders(initialData?: MockOrderRow[]) {
  return useQuery({
    queryKey: queryKeys.user.orders(),
    queryFn: async () => {
      try {
        const data = await queryFetch<{ data: MockOrderRow[] }>(
          "/api/user/orders"
        );
        const orders = data.data;
        return orders && orders.length > 0 ? orders : MOCK_USER_ORDERS;
      } catch {
        return MOCK_USER_ORDERS;
      }
    },
    initialData,
    staleTime: 60 * 1000,
  });
}
