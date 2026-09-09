"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { CartLineItem } from "@/types/cart-client";

interface CartResponse {
  data?: { items: CartLineItem[] };
  items?: CartLineItem[];
}

async function fetchServerCart(): Promise<CartLineItem[]> {
  const data = await queryFetch<CartResponse>("/api/cart");
  return data.data?.items ?? data.items ?? [];
}

/**
 * سبد سرور — فقط وقتی کاربر لاگین است enabled شود
 */
export function useServerCart(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.user.cart(),
    queryFn: fetchServerCart,
    enabled,
    staleTime: 30 * 1000,
  });
}

/**
 * همگام‌سازی سبد با سرور
 */
export function useSyncCart() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (items: CartLineItem[]) =>
      queryFetch("/api/cart", {
        method: "PUT",
        body: JSON.stringify({ items }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.user.cart() });
    },
  });
}
