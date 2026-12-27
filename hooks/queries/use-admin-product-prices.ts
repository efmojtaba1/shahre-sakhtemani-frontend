"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import { queryKeys } from "@/lib/query/keys";
import type {
  PriceEditorProduct,
  ProductPriceHistory,
} from "@/types/product-price";

/** یک ردیف فرم ویرایش قیمت — همه سطوح قیمت یک تنوع */
export interface VariationPricePayload {
  id: number;
  price: number;
  sale_price: number | null;
  sale_price_starts_at: string | null;
  sale_price_ends_at: string | null;
  wholesale_price: number | null;
  credit_price: number | null;
  cost_price: number | null;
}

async function fetchProductPriceEditor(
  id: number | string,
  signal?: AbortSignal
): Promise<PriceEditorProduct | null> {
  const res = await queryFetch<{ data: PriceEditorProduct | null }>(
    `/backend/admin/products/${id}/price-editor`,
    { signal }
  );
  return res.data ?? null;
}

/** جزئیات یک محصول (تصویر + همه سطوح قیمت) برای فرم ویرایش قیمت */
export function useProductPriceEditor(id: number | string | null) {
  return useQuery({
    queryKey: queryKeys.admin.priceEditorProduct(id ?? 0),
    queryFn: ({ signal }) => fetchProductPriceEditor(id as number | string, signal),
    enabled: id != null && id !== "",
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

/** ذخیره گروهی سطوح قیمت تنوع‌های یک محصول */
export function useSaveVariationPrices() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      variations,
    }: {
      productId: number;
      variations: VariationPricePayload[];
    }) =>
      queryFetch<{ message: string }>(
        `/backend/admin/products/${productId}/variation-prices`,
        {
          method: "PATCH",
          body: JSON.stringify({ variations }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["admin", "product", variables.productId, "price-history"],
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.priceEditorProduct(variables.productId),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.admin.products() });
      queryClient.invalidateQueries({
        queryKey: queryKeys.admin.product(variables.productId),
      });
    },
  });
}

async function fetchProductPriceHistory(
  id: number | string,
  days: number,
  signal?: AbortSignal
): Promise<ProductPriceHistory> {
  const res = await queryFetch<{ data: ProductPriceHistory }>(
    `/backend/admin/products/${id}/price-history?days=${days}`,
    { signal }
  );
  return res.data;
}

/** سری زمانی قیمت یک محصول برای نمودار (صفحه ویرایش قیمت و صفحه محصول) */
export function useProductPriceHistory(
  id: number | string | null,
  days = 90
) {
  return useQuery({
    queryKey: queryKeys.admin.productPriceHistory(id ?? 0, days),
    queryFn: ({ signal }) =>
      fetchProductPriceHistory(id as number | string, days, signal),
    enabled: id != null,
    staleTime: 30 * 1000,
    retry: false,
  });
}

async function fetchPosProductPriceHistory(
  id: number,
  signal?: AbortSignal
): Promise<ProductPriceHistory> {
  const res = await queryFetch<{ data: ProductPriceHistory }>(
    `/backend/admin/pos/products/${id}/price-history?days=30`,
    { signal }
  );
  return res.data;
}

/** تاریخچه قیمت برای مودال اطلاعات محصول در سبد فروش حضوری */
export function usePosProductPriceHistory(id: number) {
  return useQuery({
    queryKey: queryKeys.admin.posProductPriceHistory(id),
    queryFn: ({ signal }) => fetchPosProductPriceHistory(id, signal),
    staleTime: 60 * 1000,
    retry: false,
  });
}
