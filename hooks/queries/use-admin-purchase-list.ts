"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { PurchaseListItem } from "@/types/admin-product";

/** سقف per_page در API لیست خرید */
const PER_PAGE = 100;

interface PurchaseListPage {
  data: PurchaseListItem[];
  meta?: {
    current_page?: number;
    last_page?: number;
    total?: number;
  };
}

function fetchPage(page: number): Promise<PurchaseListPage> {
  return queryFetch<PurchaseListPage>(
    `/backend/admin/purchase-list?per_page=${PER_PAGE}&page=${page}`
  );
}

/**
 * جمع همهٔ صفحات لیست خرید.
 *
 * API صفحه‌بندی شده است (سقف ۱۰۰ ردیف در هر صفحه) و جدول، اکسل، PDF و چاپ
 * باید لیست کامل تنوع‌های زیر نقطه سفارش را داشته باشند، نه فقط صفحهٔ اول را.
 */
async function fetchPurchaseList(): Promise<PurchaseListItem[]> {
  const first = await fetchPage(1);
  const lastPage = first.meta?.last_page ?? 1;

  if (lastPage <= 1) return first.data ?? [];

  const rest = await Promise.all(
    Array.from({ length: lastPage - 1 }, (_, index) => fetchPage(index + 2))
  );

  return [first, ...rest].flatMap((page) => page.data ?? []);
}

/** تنوع‌هایی که موجودی‌شان زیر نقطه سفارش است */
export function useAdminPurchaseList() {
  return useQuery({
    queryKey: queryKeys.admin.purchaseList(),
    queryFn: fetchPurchaseList,
    staleTime: 30 * 1000,
  });
}
