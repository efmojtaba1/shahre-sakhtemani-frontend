"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { SiteSettingsDto } from "@/types/site-settings";
import type { ExchangeRate } from "@/types";
import type { GroupedSettings } from "@/lib/store-location";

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

/**
 * همان پاسخ /shop/settings ولی با شکل واقعی‌اش: تنظیمات گروه‌بندی‌شده
 * (group → [{ key, value, current_value }]). با useShopSettings هم‌کلید است
 * تا درخواست تکراری به بک‌اند نرود.
 */
export function useShopSettingsGrouped() {
  return useQuery({
    queryKey: queryKeys.shop.settings(),
    queryFn: () =>
      queryFetch<{ data: GroupedSettings }>("/backend/shop/settings").then(
        (r) => r.data
      ),
    staleTime: 60 * 1000,
  });
}
