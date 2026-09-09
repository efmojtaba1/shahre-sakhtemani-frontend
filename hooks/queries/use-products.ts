"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { ProductListItem } from "@/types/product-list";

interface ProductsParams {
  category?: string;
  search?: string;
}

async function fetchProducts(
  params: ProductsParams
): Promise<ProductListItem[]> {
  const qs = new URLSearchParams();
  if (params.category) qs.set("category", params.category);
  if (params.search) qs.set("search", params.search);

  const data = await queryFetch<{ data: ProductListItem[] }>(
    `/api/shop/products?${qs}`
  );
  return data.data ?? [];
}

/**
 * لیست محصولات — با initialData از SSR
 */
export function useProducts(
  params: ProductsParams = {},
  options?: { initialData?: ProductListItem[] }
) {
  return useQuery({
    queryKey: queryKeys.shop.products(params),
    queryFn: () => fetchProducts(params),
    initialData: options?.initialData,
    staleTime: 2 * 60 * 1000,
  });
}
