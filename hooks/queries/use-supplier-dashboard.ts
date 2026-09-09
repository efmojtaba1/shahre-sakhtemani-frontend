"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  SUPPLIER_DASHBOARD_STATS,
  SUPPLIER_SALES_CHART,
} from "@/data/mock-panel-data";

export interface SupplierDashboardData {
  stats: typeof SUPPLIER_DASHBOARD_STATS;
  chart: typeof SUPPLIER_SALES_CHART;
}

/**
 * داشبورد تأمین‌کننده — کش React Query
 */
export function useSupplierDashboard() {
  return useQuery({
    queryKey: queryKeys.supplier.dashboard(),
    queryFn: async (): Promise<SupplierDashboardData> => {
      try {
        const data = await queryFetch<{
          data?: SupplierDashboardData;
        }>("/api/supplier/dashboard");
        if (data.data) return data.data;
      } catch {
        /* mock */
      }
      return { stats: SUPPLIER_DASHBOARD_STATS, chart: SUPPLIER_SALES_CHART };
    },
    staleTime: 2 * 60 * 1000,
  });
}
