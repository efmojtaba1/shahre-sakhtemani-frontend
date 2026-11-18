"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { MockWithdrawal } from "@/data/mock-panel-data";

type ResolveWithdrawalInput =
  | { id: number; action: "approve"; reference_number: string }
  | { id: number; action: "reject"; admin_message: string };

async function fetchWithdrawals(): Promise<MockWithdrawal[]> {
  const res = await queryFetch<{ data: MockWithdrawal[] }>("/backend/admin/withdrawals");
  return res.data ?? [];
}

export function useAdminWithdrawals() {
  return useQuery({
    queryKey: queryKeys.admin.withdrawals(),
    queryFn: fetchWithdrawals,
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
