"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { PurchaseListItem } from "@/types/admin-product";

async function fetchPurchaseList(): Promise<PurchaseListItem[]> {
  const res = await queryFetch<{ data: PurchaseListItem[] }>(
    "/backend/admin/purchase-list"
  );
  return res.data ?? [];
}

/** تنوع‌هایی که موجودی‌شان زیر نقطه سفارش است */
export function useAdminPurchaseList() {
  return useQuery({
    queryKey: queryKeys.admin.purchaseList(),
    queryFn: fetchPurchaseList,
    staleTime: 30 * 1000,
  });
}
