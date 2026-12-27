"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { fetchAllPages } from "@/lib/query/fetch-all";
import { queryFetch } from "@/lib/query/fetcher";
import type { MockWithdrawal } from "@/data/mock-panel-data";

type ResolveWithdrawalInput =
  | { id: number; action: "approve"; reference_number: string }
  | { id: number; action: "reject"; admin_message: string };

async function fetchWithdrawals(signal?: AbortSignal): Promise<MockWithdrawal[]> {
  return fetchAllPages<MockWithdrawal>("/backend/admin/withdrawals", { signal });
}

export function useAdminWithdrawals() {
  return useQuery({
    queryKey: queryKeys.admin.withdrawals(),
    queryFn: ({ signal }) => fetchWithdrawals(signal),
    staleTime: 60 * 1000,
  });
}

export function useResolveWithdrawal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ResolveWithdrawalInput) =>
      queryFetch(`/backend/admin/withdrawals/${input.id}`, {
        method: "POST",
        body: JSON.stringify(input),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.withdrawals() });
    },
  });
}
