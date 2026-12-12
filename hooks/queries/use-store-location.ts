"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  readStoreLocation,
  type GroupedSettings,
  type StoreLocation,
} from "@/lib/store-location";

/**
 * موقعیت فروشگاه از تنظیمات عمومی سایت.
 * عمدا همان کلید کش useShopSettings را دارد تا درخواست تکراری به
 * /shop/settings نرود (هر دو از یک endpoint می‌خوانند).
 */
export function useStoreLocation() {
  return useQuery({
    queryKey: queryKeys.shop.settings(),
    queryFn: () =>
      queryFetch<{ data: GroupedSettings }>("/backend/shop/settings").then(
        (r) => r.data
      ),
    select: (data): StoreLocation => readStoreLocation(data),
    staleTime: 60 * 1000,
  });
}
