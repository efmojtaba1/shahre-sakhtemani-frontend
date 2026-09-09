"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { MOCK_WALLET, type MockWalletTx } from "@/data/mock-panel-data";

export interface WalletData {
  balance: number;
  transactions: MockWalletTx[];
}

async function fetchWallet(): Promise<WalletData> {
  try {
    const data = await queryFetch<{ data?: WalletData }>("/api/user/wallet");
    if (data.data) return data.data;
  } catch {
    /* mock */
  }
  return MOCK_WALLET;
}

/**
 * کیف پول — موجودی و تراکنش‌ها
 */
export function useWallet(initialData?: WalletData) {
  return useQuery({
    queryKey: queryKeys.user.wallet(),
    queryFn: fetchWallet,
    initialData,
    staleTime: 30 * 1000,
  });
}

/**
 * شارژ کیف پول از درگاه
 */
export function useWalletCharge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (amount: number) =>
      queryFetch<{ redirect_url?: string; payment_url?: string }>(
        "/api/wallet/charge",
        {
          method: "POST",
          body: JSON.stringify({ amount }),
        }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.user.wallet() });
    },
  });
}
