"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";

export interface SupplierAnalyticsData {
  stats: {
    conversion_percent: number;
    avg_basket: number;
    product_views: number;
    growth_percent: number;
  };
  chart: { month: string; amount: number }[];
  top_products: { name: string; sales: number; revenue: number }[];
}

const MOCK_ANALYTICS: SupplierAnalyticsData = {
  stats: {
    conversion_percent: 3.2,
    avg_basket: 294_000,
    product_views: 1240,
    growth_percent: 12.5,
  },
  chart: [
    { month: "فروردین", amount: 4_200_000 },
    { month: "اردیبهشت", amount: 5_100_000 },
    { month: "خرداد", amount: 4_800_000 },
  ],
  top_products: [
    { name: "اسپرسو بن مانو", sales: 48, revenue: 8_400_000 },
    { name: "قهوه ترک مقدم", sales: 32, revenue: 4_928_000 },
  ],
};

export function useSupplierAnalytics() {
  return useQuery({
    queryKey: queryKeys.supplier.analytics(),
    queryFn: async () => {
      try {
        const res = await queryFetch<{ data: SupplierAnalyticsData }>(
          "/api/supplier/analytics"
        );
        if (res.data) return res.data;
      } catch {
        /* mock fallback */
      }
      return MOCK_ANALYTICS;
    },
    staleTime: 60 * 1000,
  });
}
