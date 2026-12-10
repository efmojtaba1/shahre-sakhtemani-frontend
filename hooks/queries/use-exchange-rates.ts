"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { DEFAULT_EXCHANGE_RATES } from "@/lib/currency";
import type { ExchangeRate } from "@/types";

async function fetchExchangeRates(): Promise<ExchangeRate[]> {
  try {
    const json = await queryFetch<{
      data?: { exchange_rates?: ExchangeRate[] };
      exchange_rates?: ExchangeRate[];
    }>("/backend/shop/settings");

    const list =
      json.data?.exchange_rates ?? json.exchange_rates;
    if (Array.isArray(list) && list.length > 0) return list;
  } catch {
    /* fallback */
  }
  return DEFAULT_EXCHANGE_RATES;
}

/**
 * نرخ ارز — کش ۱۰ دقیقه
 */
export function useExchangeRates() {
  return useQuery({
    queryKey: queryKeys.shop.exchangeRates(),
    queryFn: fetchExchangeRates,
    staleTime: 10 * 60 * 1000,
  });
}
