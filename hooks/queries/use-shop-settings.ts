"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { SiteSettingsDto } from "@/types/site-settings";
import type { ExchangeRate } from "@/types";

export interface ShopSettingsPayload extends SiteSettingsDto {
  exchange_rates?: ExchangeRate[];
}

export function useShopSettings() {
  return useQuery({
    queryKey: queryKeys.shop.settings(),
    queryFn: () =>
      queryFetch<{ data: ShopSettingsPayload }>("/backend/shop/settings").then(
        (r) => r.data
      ),
    staleTime: 60 * 1000,
  });
}
