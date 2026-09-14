"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { MOCK_WITHDRAWALS, type MockWithdrawal } from "@/data/mock-panel-data";

async function fetchWithdrawals(): Promise<MockWithdrawal[]> {
  try {
    const data = await queryFetch<{ data: MockWithdrawal[] }>(
      "/backend/admin/withdrawals"
    );
    return data.data?.length ? data.data : MOCK_WITHDRAWALS;
  } catch {
    return MOCK_WITHDRAWALS;
  }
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
    mutationFn: ({
      id,
      action,
    }: {
      id: number;
      action: "approve" | "reject";
    }) =>
      queryFetch(`/backend/admin/withdrawals/${id}`, {
        method: "POST",
        body: JSON.stringify({ action }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.withdrawals() });
    },
  });
}
