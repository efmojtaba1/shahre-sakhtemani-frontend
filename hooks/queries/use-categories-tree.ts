"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { Category } from "@/types/models";

async function fetchCategoriesTree(): Promise<Category[]> {
  const res = await queryFetch<{ data: Category[] }>("/api/shop/categories");
  return res.data ?? [];
}

export function useCategoriesTree(options?: { initialData?: Category[] }) {
  return useQuery({
    queryKey: queryKeys.shop.categories(),
    queryFn: fetchCategoriesTree,
    initialData: options?.initialData,
    staleTime: 5 * 60 * 1000,
  });
}
