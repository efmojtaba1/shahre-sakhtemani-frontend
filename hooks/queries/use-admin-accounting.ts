"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type {
  BalanceSheetData,
  CashFlowData,
  GeneralLedgerRow,
  ProfitLossData,
  TrialBalanceRow,
} from "@/types/admin-accounting";

/** بازه تاریخ به کوئری‌استرینگ — خالی اگر هر دو نامشخص */
export function periodParams(from?: string, to?: string): Record<string, string> {
  const p: Record<string, string> = {};
  if (from) p.from = from;
  if (to) p.to = to;
  return p;
}

function qs(params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== null) q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** تراز آزمایشی — فاز ۷ */
export function useTrialBalance() {
  return useQuery({
    queryKey: queryKeys.admin.accounting.trialBalance(),
    queryFn: async () => {
      const res = await queryFetch<{
        data: TrialBalanceRow[];
        meta: { total_debit: number; total_credit: number };
      }>("/backend/admin/trial-balance");
      return res;
    },
    staleTime: 60 * 1000,
  });
}

/** سود و زیان — فاز ۷ */
export function useProfitLoss(from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.admin.accounting.profitLoss({ from, to }),
    queryFn: async () => {
      const res = await queryFetch<{ data: ProfitLossData }>(
        `/backend/admin/accounting/profit-loss${qs(periodParams(from, to))}`
      );
      return res.data;
    },
    staleTime: 60 * 1000,
  });
}

/** ترازنامه — فاز ۷ */
export function useBalanceSheet(asOf?: string) {
  return useQuery({
    queryKey: queryKeys.admin.accounting.balanceSheet({ asOf }),
    queryFn: async () => {
      const res = await queryFetch<{ data: BalanceSheetData }>(
        `/backend/admin/accounting/balance-sheet${qs(asOf ? { as_of: asOf } : {})}`
      );
      return res.data;
    },
    staleTime: 60 * 1000,
  });
}

/** دفتر کل — فاز ۷ */
export function useGeneralLedger(accountId?: number, from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.admin.accounting.generalLedger({ accountId, from, to }),
    queryFn: async () => {
      const res = await queryFetch<{
        data: Omit<GeneralLedgerRow, "id">[];
        meta: { count: number; total_debit: number; total_credit: number };
      }>(
        `/backend/admin/accounting/general-ledger${qs({
          account_id: accountId,
          ...periodParams(from, to),
        })}`
      );
      // DataTable به id نیاز دارد — اندیس ردیف را id می‌کنیم
      return {
        ...res,
        data: (res.data ?? []).map((r, idx) => ({ ...r, id: idx })),
      };
    },
    staleTime: 60 * 1000,
  });
}

/** گردش نقدینگی — فاز ۷ */
export function useCashFlow(from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.admin.accounting.cashFlow({ from, to }),
    queryFn: async () => {
      const res = await queryFetch<{ data: Omit<CashFlowData, "transactions"> & { transactions: Omit<CashFlowData["transactions"][number], "id">[] } }>(
        `/backend/admin/accounting/cash-flow${qs(periodParams(from, to))}`
      );
      // DataTable به id نیاز دارد — اندیس تراکنش را id می‌کنیم
      return {
        ...res.data,
        transactions: (res.data.transactions ?? []).map((r, idx) => ({ ...r, id: idx })),
      };
    },
    staleTime: 60 * 1000,
  });
}

/** دانلود خروجی CSV گزارش‌ها — فاز ۷ (با هدر احراز، از طریق blob) */
export async function downloadAccountingExport(
  report: "trial-balance" | "profit-loss" | "general-ledger" | "cash-flow",
  from?: string,
  to?: string
): Promise<void> {
  // queryFetch همیشه JSON می‌خواند؛ برای CSV باید fetch خام بزنیم
  const { backendUrlFor, withAuthHeader } = await import("@/lib/query/fetcher");
  // مسیر مستقیم API + کوکی نشست؛ fetch نسبی /backend درخواست را بی‌احراز هویت می‌فرستد
  const res = await fetch(
    backendUrlFor(`/backend/admin/accounting/export${qs({ report, ...periodParams(from, to) })}`),
    { headers: withAuthHeader(), credentials: "include" }
  );
  if (!res.ok) throw new Error("خطا در دریافت خروجی CSV");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${report}-${from ?? "all"}_${to ?? "now"}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** دانلود خروجی اظهارنامه مالیات — فاز ۵ */
export async function downloadTaxExport(from?: string, to?: string): Promise<void> {
  const { backendUrlFor, withAuthHeader } = await import("@/lib/query/fetcher");
  const res = await fetch(
    backendUrlFor(`/backend/admin/tax/export${qs(periodParams(from, to))}`),
    { headers: withAuthHeader(), credentials: "include" }
  );
  if (!res.ok) throw new Error("خطا در دریافت خروجی اظهارنامه");
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tax-statement-${from ?? "all"}_${to ?? "now"}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ─── حساب‌ها و سند دفتر روزنامه ─── */

export interface AccountRow {
  id: number;
  code: string;
  name: string;
  type: string;
  parent_id?: number | null;
  is_active?: boolean;
  children?: AccountRow[];
}

export interface JournalLineInput {
  account_id: number;
  debit?: number;
  credit?: number;
  description?: string;
}

/** درخت حساب‌های فعال — GET admin/accounts */
export function useAccounts() {
  return useQuery({
    queryKey: ["admin", "accounting", "accounts"] as const,
    queryFn: async () => {
      const res = await queryFetch<{ data: AccountRow[] }>("/backend/admin/accounts");
      return res.data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

/** ایجاد حساب جدید — POST admin/accounts */
export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { code: string; name: string; type: string; parent_id?: number | null }) =>
      queryFetch("/backend/admin/accounts", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "accounting", "accounts"] }),
  });
}

/** ثبت سند دفتر روزنامه — POST admin/journal-entries */
export function useCreateJournalEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      entry_number?: string;
      entry_date?: string;
      description: string;
      lines: JournalLineInput[];
    }) =>
      queryFetch("/backend/admin/journal-entries", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "accounting"] });
    },
  });
}
