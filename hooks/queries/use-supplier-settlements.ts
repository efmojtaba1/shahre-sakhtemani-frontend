"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { MOCK_SETTLEMENTS, type MockSettlement } from "@/data/mock-panel-data";

async function fetchSettlements(): Promise<MockSettlement[]> {
  try {
    const data = await queryFetch<{ data: MockSettlement[] }>(
      "/api/supplier/settlements"
    );
    return data.data?.length ? data.data : MOCK_SETTLEMENTS;
  } catch {
    return MOCK_SETTLEMENTS;
  }
}

export function useSupplierSettlements() {
  return useQuery({
    queryKey: queryKeys.supplier.settlements(),
    queryFn: fetchSettlements,
    staleTime: 60 * 1000,
  });
}

export function useRequestSettlement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { amount: number; iban: string }) =>
      queryFetch("/api/supplier/settlements", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.supplier.settlements() });
    },
  });
}
