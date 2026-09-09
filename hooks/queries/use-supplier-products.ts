"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  MOCK_SUPPLIER_PRODUCTS,
  type MockSupplierProduct,
} from "@/data/mock-panel-data";

async function fetchSupplierProducts(): Promise<MockSupplierProduct[]> {
  try {
    const data = await queryFetch<{ data: MockSupplierProduct[] }>(
      "/api/supplier/products"
    );
    return data.data?.length ? data.data : MOCK_SUPPLIER_PRODUCTS;
  } catch {
    return MOCK_SUPPLIER_PRODUCTS;
  }
}

export function useSupplierProducts() {
  return useQuery({
    queryKey: queryKeys.supplier.products(),
    queryFn: fetchSupplierProducts,
    staleTime: 60 * 1000,
  });
}

export function useCreateSupplierProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<MockSupplierProduct>) =>
      queryFetch("/api/supplier/products", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.products() });
    },
  });
}
