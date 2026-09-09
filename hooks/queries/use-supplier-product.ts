"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  MOCK_SUPPLIER_PRODUCTS,
  type MockSupplierProduct,
} from "@/data/mock-panel-data";

async function fetchProduct(id: string): Promise<MockSupplierProduct | null> {
  try {
    const data = await queryFetch<{ data: MockSupplierProduct }>(
      `/api/supplier/products/${id}`
    );
    return data.data ?? null;
  } catch {
    return MOCK_SUPPLIER_PRODUCTS.find((p) => p.id === Number(id)) ?? null;
  }
}

export function useSupplierProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.supplier.product(id),
    queryFn: () => fetchProduct(id),
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

export function useUpdateSupplierProduct(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<MockSupplierProduct>) =>
      queryFetch(`/api/supplier/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.product(id) });
      qc.invalidateQueries({ queryKey: queryKeys.supplier.products() });
    },
  });
}
