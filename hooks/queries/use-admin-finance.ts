"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import type {
  AdjustmentNoteRow,
  BankAccountRow,
  BankTransactionRow,
  InstallmentRow,
  InventoryValuationRow,
  Paginated,
  PosShiftRow,
  ProformaRow,
  PurchaseOrderRow,
  StockCountRow,
  StockMovementRow,
  TaxReportData,
} from "@/types/admin-accounting";

function qs(params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== null) q.set(k, String(v));
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

/* ═══════════ انبار (فاز ۳) ═══════════ */

export function useInventoryValuation() {
  return useQuery({
    queryKey: queryKeys.admin.inventory.valuation(),
    queryFn: async () => {
      const res = await queryFetch<{
        data: Omit<InventoryValuationRow, "id">[];
        meta: { total_value: number; total_items: number };
      }>("/backend/admin/inventory/valuation");
      return {
        ...res,
        // DataTable به id نیاز دارد — variation_id را id می‌کنیم
        data: (res.data ?? []).map((r) => ({ ...r, id: r.variation_id })),
      };
    },
    staleTime: 60 * 1000,
  });
}

export function useStockMovements(variationId?: number) {
  return useQuery({
    queryKey: queryKeys.admin.inventory.movements({ variationId }),
    queryFn: async () => {
      const res = await queryFetch<Paginated<StockMovementRow>>(
        `/backend/admin/inventory/movements${qs({ variation_id: variationId, per_page: 50 })}`
      );
      return res;
    },
    staleTime: 30 * 1000,
  });
}

export function useStockCounts() {
  return useQuery({
    queryKey: queryKeys.admin.inventory.stockCounts(),
    queryFn: async () => {
      const res = await queryFetch<Paginated<StockCountRow>>(
        "/backend/admin/inventory/stock-counts"
      );
      return res.data;
    },
    staleTime: 30 * 1000,
  });
}

export function useCreateStockCount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      note?: string;
      items: { variation_id: number; counted_quantity: number }[];
    }) => {
      const res = await queryFetch<{ data: StockCountRow }>(
        "/backend/admin/inventory/stock-counts",
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.inventory.stockCounts() });
    },
  });
}

export function useAdjustStockCount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; reason?: string }) => {
      const res = await queryFetch<{ data: StockCountRow }>(
        `/backend/admin/inventory/stock-counts/${vars.id}/adjust`,
        {
          method: "POST",
          body: JSON.stringify({ reason: vars.reason ?? "" }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.inventory.stockCounts() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.inventory.valuation() });
    },
  });
}

/* ═══════════ مالیات (فاز ۵) ═══════════ */

export function useTaxReport(from?: string, to?: string) {
  return useQuery({
    queryKey: queryKeys.admin.tax.report({ from, to }),
    queryFn: async () => {
      const res = await queryFetch<{ data: TaxReportData }>(
        `/backend/admin/tax/report${qs({ from, to })}`
      );
      return res.data;
    },
    staleTime: 60 * 1000,
  });
}

/* ═══════════ پیش‌فاکتور (فاز ۲) ═══════════ */

export function useProformas() {
  return useQuery({
    queryKey: queryKeys.admin.proformas(),
    queryFn: async () => {
      const res = await queryFetch<{ data: ProformaRow[] }>(
        "/backend/admin/proformas"
      );
      return res.data ?? [];
    },
    staleTime: 30 * 1000,
  });
}

export function useProformaAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; action: "convert" | "cancel" }) => {
      const res = await queryFetch<{ data: ProformaRow }>(
        `/backend/admin/proformas/${vars.id}/${vars.action}`,
        { method: "POST", timeoutMs: ADMIN_WRITE_TIMEOUT_MS }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.proformas() });
    },
  });
}

/* ═══════════ سفارش خرید (فاز ۳) ═══════════ */

export function usePurchaseOrders() {
  return useQuery({
    queryKey: queryKeys.admin.purchaseOrders(),
    queryFn: async () => {
      const res = await queryFetch<{ data: PurchaseOrderRow[] }>(
        "/backend/admin/purchase-orders"
      );
      return res.data ?? [];
    },
    staleTime: 30 * 1000,
  });
}

export function usePurchaseOrderAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; action: "approve" | "receive" | "cancel" }) => {
      const res = await queryFetch<{ data: PurchaseOrderRow }>(
        `/backend/admin/purchase-orders/${vars.id}/${vars.action}`,
        { method: "POST", timeoutMs: ADMIN_WRITE_TIMEOUT_MS }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.purchaseOrders() });
    },
  });
}

/* ═══════════ بانک و تطبیق (فاز ۶) ═══════════ */

export function useBankAccounts() {
  return useQuery({
    queryKey: queryKeys.admin.bankAccounts(),
    queryFn: async () => {
      const res = await queryFetch<{ data: BankAccountRow[] }>(
        "/backend/admin/bank-accounts"
      );
      return res.data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

export function useBankTransactions(accountId: number | null) {
  return useQuery({
    queryKey: queryKeys.admin.bankTransactions(accountId ?? 0),
    queryFn: async () => {
      const res = await queryFetch<Paginated<BankTransactionRow>>(
        `/backend/admin/bank-accounts/${accountId}/transactions`
      );
      return res.data;
    },
    enabled: accountId != null,
    staleTime: 30 * 1000,
  });
}

export function useMatchBankTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      accountId: number;
      transactionId: number;
      paymentId?: number;
    }) => {
      const res = await queryFetch<{ data: BankTransactionRow }>(
        `/backend/admin/bank-accounts/${vars.accountId}/transactions/${vars.transactionId}/match`,
        {
          method: "POST",
          body: JSON.stringify(
            vars.paymentId ? { payment_id: vars.paymentId } : {}
          ),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: queryKeys.admin.bankTransactions(vars.accountId),
      });
      qc.invalidateQueries({ queryKey: queryKeys.admin.bankAccounts() });
    },
  });
}

/* ═══════════ شیفت POS (فاز ۶) ═══════════ */

export function useCurrentPosShift() {
  return useQuery({
    queryKey: queryKeys.admin.posShifts.current(),
    queryFn: async () => {
      const res = await queryFetch<{ data: PosShiftRow | null }>(
        "/backend/admin/pos-shifts/current"
      );
      return res.data;
    },
    staleTime: 15 * 1000,
  });
}

export function usePosShiftAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      action: "open" | "close";
      shiftId?: number;
      openingCash?: number;
      actualCash?: number;
      note?: string;
    }) => {
      if (vars.action === "open") {
        const res = await queryFetch<{ data: PosShiftRow }>(
          "/backend/admin/pos-shifts/open",
          {
            method: "POST",
            body: JSON.stringify({
              opening_cash: vars.openingCash ?? 0,
              note: vars.note ?? "",
            }),
            timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
          }
        );
        return res.data;
      }
      const res = await queryFetch<{ data: PosShiftRow }>(
        `/backend/admin/pos-shifts/${vars.shiftId}/close`,
        {
          method: "POST",
          body: JSON.stringify({
            actual_cash: vars.actualCash ?? 0,
            note: vars.note ?? "",
          }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posShifts.current() });
    },
  });
}

/* ═══════════ اقساط و چک (فاز ۶) ═══════════ */

export function useInstallments(params?: { status?: string; overdue?: boolean }) {
  return useQuery({
    queryKey: queryKeys.admin.installments(params ?? {}),
    queryFn: async () => {
      const res = await queryFetch<Paginated<InstallmentRow>>(
        `/backend/admin/installments${qs({
          status: params?.status,
          overdue: params?.overdue ? 1 : undefined,
          per_page: 50,
        })}`
      );
      return res.data;
    },
    staleTime: 30 * 1000,
  });
}

export function usePayInstallment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      installmentId: number;
      amount: number;
      method: string;
      reference?: string;
    }) => {
      const res = await queryFetch<{ data: InstallmentRow }>(
        `/backend/admin/installments/${vars.installmentId}/pay`,
        {
          method: "POST",
          body: JSON.stringify({
            amount: vars.amount,
            method: vars.method,
            reference: vars.reference ?? "",
          }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "installments"] });
    },
  });
}

/* ═══════════ اصلاحیه سفارش — credit/debit note (فاز ۲) ═══════════ */

export function useAdjustmentNotes(orderNumber: string) {
  return useQuery({
    queryKey: queryKeys.admin.adjustmentNotes(orderNumber),
    queryFn: async () => {
      const res = await queryFetch<{ data: AdjustmentNoteRow[] }>(
        `/backend/admin/orders/${orderNumber}/adjustment-notes`
      );
      return res.data ?? [];
    },
    enabled: !!orderNumber,
    staleTime: 30 * 1000,
  });
}

export function useCreateAdjustmentNote(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      type: "credit" | "debit";
      amount: number;
      reason: string;
    }) => {
      const res = await queryFetch<{ data: AdjustmentNoteRow }>(
        `/backend/admin/orders/${orderNumber}/adjustment-notes`,
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: queryKeys.admin.adjustmentNotes(orderNumber),
      });
    },
  });
}
