"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import type {
  AdjustmentNoteRow,
  BankAccountRow,
  BankTransactionRow,
  ChequeRow,
  InstallmentRow,
  InventoryValuationRow,
  Paginated,
  PosShiftRow,
  ProformaRow,
  PurchaseOrderDetail,
  PurchaseOrderRow,
  StockCountRow,
  StockMovementRow,
  TaxReportData,
} from "@/types/admin-accounting";
import type { PosOrder } from "@/types/pos";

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

/** یک ردیف پیش‌فاکتور با جزئیات کامل — برای بارگذاری در فرم فروش حضوری */
export interface ProformaDetailItem {
  id: number;
  product_id: number;
  product_variation_id: number;
  product_name: string;
  variation_name: string | null;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  total_price: number;
  /** موجودی فعلی تنوع — برای سقف تعداد در فرم فروش حضوری */
  variation?: { id: number; product_id: number; quantity: number } | null;
  /** قیمت فروش امروز تنوع — اگر در فروش ویژهٔ فعال باشد همان flash_price، وگرنه final_price؛ null اگر وریشن حذف شده */
  current_unit_price?: number | null;
  /** آیا تنوع در فروش ویژهٔ فعالِ امروز است (flash_price معتبر با ظرفیت مانده) */
  flash_sale_active?: boolean;
  /** آیا حراجِ تنوع (sale_price) ست است */
  sale_active?: boolean;
}

export interface ProformaDetail extends ProformaRow {
  buyer_address?: string | null;
  items: ProformaDetailItem[];
}

/** جزئیات یک پیش‌فاکتور با اقلام — ویرایش در فرم فروش حضوری */
export async function fetchProformaDetail(
  id: number,
  signal?: AbortSignal
): Promise<ProformaDetail | null> {
  const res = await queryFetch<{ data: ProformaDetail | null }>(
    `/backend/admin/proformas/${id}`,
    { signal }
  );
  return res.data ?? null;
}

async function fetchInvoicePdf(invoiceId: number): Promise<Blob> {
  const { backendUrlFor, withAuthHeader } = await import("@/lib/query/fetcher");
  const headers = withAuthHeader({ Accept: "application/pdf" });
  delete headers["Content-Type"];
  const pdfPath = `/backend/admin/invoices/${invoiceId}/pdf`;
  let res: Response;
  try {
    // مسیر مستقیم API (یک hop کمتر)؛ قطعی شبکه/CORS → fallback روی proxy BFF
    res = await fetch(backendUrlFor(pdfPath), { headers });
  } catch {
    res = await fetch(pdfPath, { headers });
  }

  if (!res.ok) {
    const responseText = await res.text();
    let message = `خطا در دریافت PDF فاکتور (HTTP ${res.status})`;
    try {
      const payload = JSON.parse(responseText) as { message?: unknown };
      if (typeof payload.message === "string" && payload.message.trim()) {
        message = payload.message;
      }
    } catch {
      if (responseText.trim()) message = responseText.trim();
    }
    throw new Error(message);
  }

  const blob = await res.blob();
  const headerType = res.headers.get("content-type")?.split(";")[0].trim();
  const pdfBlob =
    blob.type === "application/pdf" || headerType === "application/pdf"
      ? blob
      : new Blob([blob], { type: "application/pdf" });
  const signature = new TextDecoder().decode(
    await pdfBlob.slice(0, 5).arrayBuffer()
  );
  if (signature !== "%PDF-") {
    throw new Error("پاسخ سرور فایل PDF معتبر نیست.");
  }
  return pdfBlob;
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

/* ═══════════ مرجوعی سفارش — refunds (فاز ۲) ═══════════ */

export interface RefundRow {
  id: number;
  refund_number?: string;
  order_id: number;
  shipment_id?: number | null;
  kind?: string;
  amount: number;
  reason: string | null;
  admin_note?: string | null;
  status: string;
  /** none | pending (واریز دستی لازم) | paid */
  payout_status?: string;
  payout_reference?: string | null;
  payout_paid_at?: string | null;
  order?: { id: number; order_number: string } | null;
  user?: { id: number; first_name?: string | null; last_name?: string | null; phone?: string | null } | null;
  created_at: string;
  items?: {
    id: number;
    order_item_id: number;
    quantity: number;
    amount: number;
    order_item?: { id: number; product_name?: string | null } | null;
  }[];
}

export function useRefunds(orderNumber: string) {
  return useQuery({
    queryKey: ["admin", "refunds", orderNumber],
    queryFn: async () => {
      const res = await queryFetch<{ data: RefundRow[] }>(
        `/backend/admin/orders/${orderNumber}/refunds`
      );
      return res.data ?? [];
    },
    enabled: !!orderNumber,
    staleTime: 30 * 1000,
  });
}

export function useCreateRefund(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      reason?: string;
      items: { order_item_id: number; quantity: number }[];
    }) => {
      const res = await queryFetch<{ data: RefundRow }>(
        `/backend/admin/orders/${orderNumber}/refunds`,
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds", orderNumber] });
    },
  });
}

/** تایید درخواست مرجوعی مشتری — مرجوعی کامل (انبار، وجه، سند) اجرا می‌شود */
export function useApproveRefund(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (refundId: number) => {
      const res = await queryFetch<{ data: RefundRow }>(
        `/backend/admin/refunds/${refundId}/approve`,
        { method: "POST", body: JSON.stringify({}), timeoutMs: ADMIN_WRITE_TIMEOUT_MS }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds", orderNumber] });
      qc.invalidateQueries({ queryKey: ["admin", "order", orderNumber] });
    },
  });
}

/** رد درخواست مرجوعی مشتری (بدون اثر مالی) */
export function useRejectRefund(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { refundId: number; adminNote?: string }) => {
      const res = await queryFetch<{ data: RefundRow }>(
        `/backend/admin/refunds/${vars.refundId}/reject`,
        {
          method: "POST",
          body: JSON.stringify({ admin_note: vars.adminNote || undefined }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds", orderNumber] });
      qc.invalidateQueries({ queryKey: ["admin", "order", orderNumber] });
    },
  });
}

/** اقلام سفارش برای فرم مرجوعی — از endpoint جزئیات سفارش compat */
export interface OrderItemLite {
  id: number;
  name: string;
  variation_name?: string | null;
  quantity: number;
  unit_price: number;
}

export function useOrderItemsForRefund(orderNumber: string) {
  return useQuery({
    queryKey: ["admin", "orderItems", orderNumber],
    queryFn: async () => {
      const res = await queryFetch<{ data: { items?: OrderItemLite[] } }>(
        `/backend/admin/orders/${orderNumber}`
      );
      return res.data?.items ?? [];
    },
    enabled: !!orderNumber,
    staleTime: 60 * 1000,
  });
}

/**
 * صف سراسری درخواست‌های مرجوعی/تعویض در انتظار بررسی.
 * پیش‌تر endpoint ساخته شده بود ولی هیچ‌جای UI آن را نمی‌خواند و درخواست‌ها
 * فقط با باز کردن تک‌تک سفارش‌ها دیده می‌شدند.
 */
export function usePendingRefunds() {
  return useQuery({
    queryKey: ["admin", "refunds", "pending"],
    queryFn: async () => {
      const res = await queryFetch<{ data: RefundRow[] }>("/backend/admin/refunds/pending");
      return res.data ?? [];
    },
    staleTime: 30 * 1000,
  });
}

export function useApprovePendingRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (refundId: number) => {
      const res = await queryFetch<{ data: RefundRow }>(
        `/backend/admin/refunds/${refundId}/approve`,
        { method: "POST", body: JSON.stringify({}), timeoutMs: ADMIN_WRITE_TIMEOUT_MS }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds"] });
    },
  });
}

export function useRejectPendingRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { refundId: number; adminNote?: string }) => {
      const res = await queryFetch<{ data: RefundRow }>(
        `/backend/admin/refunds/${vars.refundId}/reject`,
        {
          method: "POST",
          body: JSON.stringify({ admin_note: vars.adminNote || undefined }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds"] });
    },
  });
}

/** ثبت واریز دستی مبلغ مرجوعی درگاهی (زرین‌پال/زیبال برگشت خودکار ندارند) */
export function useRecordRefundPayout(orderNumber: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { refundId: number; reference?: string }) => {
      const res = await queryFetch<{ data: RefundRow }>(
        `/backend/admin/refunds/${vars.refundId}/payout`,
        {
          method: "POST",
          body: JSON.stringify({ reference: vars.reference || undefined }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "refunds", orderNumber] });
      qc.invalidateQueries({ queryKey: ["admin", "refunds", "pending"] });
    },
  });
}

/* ═══════════ فاکتورهای رسمی — invoices (فاز ۵) ═══════════ */

export interface OfficialInvoiceRow {
  id: number;
  invoice_number: string;
  serial_number: number;
  buyer_full_name: string;
  buyer_phone: string | null;
  buyer_national_code: string;
  total_amount: number;
  tax_rate: number;
  tax_amount: number;
  discount_amount: number;
  final_amount: number;
  status: "issued" | "cancelled" | "refunded" | string;
  created_at: string;
  order?: { id: number; order_number: string } | null;
}

export function useInvoices(search?: string) {
  return useQuery({
    queryKey: ["admin", "invoices", search ?? ""],
    queryFn: async () => {
      const res = await queryFetch<Paginated<OfficialInvoiceRow>>(
        `/backend/admin/invoices${qs({ search, per_page: 50 })}`
      );
      return res.data;
    },
    staleTime: 30 * 1000,
  });
}

export function useInvoicePrintPreview(invoiceId: number | null) {
  return useQuery({
    queryKey: ["admin", "invoices", "print-preview", invoiceId],
    queryFn: async () => {
      const res = await queryFetch<{ data: PosOrder }>(
        `/backend/admin/invoices/${invoiceId}/print-preview`
      );
      return res.data;
    },
    enabled: invoiceId !== null,
    staleTime: 30 * 1000,
    retry: false,
  });
}

export function useCancelInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; reason: string }) => {
      const res = await queryFetch<{ data: OfficialInvoiceRow }>(
        `/backend/admin/invoices/${vars.id}/cancel`,
        {
          method: "POST",
          body: JSON.stringify({ reason: vars.reason }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "invoices"] });
    },
  });
}

/* ═══════════ فرم‌های ایجاد (فازهای ۲/۳/۶) ═══════════ */

export function useCreateProforma() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      user_id?: number;
      buyer_name?: string;
      buyer_national_code?: string;
      buyer_phone?: string;
      buyer_address?: string;
      valid_until?: string;
      tax_rate?: number;
      items: { product_variation_id: number; quantity: number; discount_amount?: number }[];
    }) => {
      const res = await queryFetch<{ data: ProformaRow }>(
        "/backend/admin/proformas",
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.proformas() });
      // لیست «فاکتورهای امروز» در POS هم پیش‌فاکتورها را نشان می‌دهد
      qc.invalidateQueries({ queryKey: ["admin", "pos", "proformas"] });
    },
  });
}

/** بدنهٔ ثبت/ویرایش فاکتور خرید (اقلام، پرداخت‌ها و اطلاعات فاکتور) */
export interface PurchaseOrderPayload {
  /** طرف حساب فاکتور (پایه جدید) */
  party_id?: number;
  /** سازگاری با فرم‌های قدیمی */
  supplier_id?: number;
  expected_at?: string;
  notes?: string;
  /** ثبت سند و رسید انبار در همان درخواست (افزایش فوری موجودی) */
  receive_now?: boolean;
  payment_type?: "cash" | "credit";
  payment_method?: "cash" | "pos" | "card_to_card" | "online";
  paid_amount?: number;
  discount_amount?: number;
  shipping_amount?: number;
  tax_amount?: number;
  invoice_number?: string;
  invoice_date?: string;
  due_at?: string;
  /** ردیف‌های پرداخت با نوع خرید و سررسید هر ردیف */
  payments?: {
    method: "cash" | "pos" | "card_to_card" | "online" | "cheque" | "credit";
    amount?: number;
    payment_type?: "cash" | "credit";
    due_at?: string;
    reference?: string;
    /** مشخصات چک */
    bank_name?: string;
    sayad_id?: string;
    /** شماره سری چک */
    serial_number?: string;
    /** ۴ رقم آخر کارت مبدأ (کارت به کارت) */
    card_last4?: string;
  }[];
  /** انبار مقصد فاکتور و اطلاعات حمل */
  warehouse_id?: number;
  waybill_number?: string;
  vehicle_plate?: string;
  items: {
    product_variation_id: number;
    quantity: number;
    unit_cost: number;
    discount_amount?: number;
  }[];
}

export function useCreatePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: PurchaseOrderPayload) => {
      const res = await queryFetch<{ data: PurchaseOrderRow }>(
        "/backend/admin/purchase-orders",
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.purchaseOrders() });
      // رسید انبار موجودی/بهای میانگین را تغییر می‌دهد
      qc.invalidateQueries({ queryKey: ["admin", "products"] });
      qc.invalidateQueries({ queryKey: ["admin", "inventory"] });
    },
  });
}

/** جزئیات یک فاکتور خرید (اقلام، پرداخت‌ها و طرف حساب) */
export function usePurchaseOrderDetail(id: number | null) {
  return useQuery({
    queryKey: queryKeys.admin.purchaseOrder(id ?? "none"),
    queryFn: async () => {
      const res = await queryFetch<{ data: PurchaseOrderDetail }>(
        `/backend/admin/purchase-orders/${id}`
      );
      return res.data;
    },
    enabled: id !== null,
    staleTime: 10 * 1000,
  });
}

/** ویرایش فاکتور خرید پیش‌نویس: اقلام و ردیف‌های پرداخت جایگزین می‌شوند */
export function useUpdatePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: number; payload: PurchaseOrderPayload }) => {
      const res = await queryFetch<{ data: PurchaseOrderRow }>(
        `/backend/admin/purchase-orders/${vars.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(vars.payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.purchaseOrders() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.purchaseOrder(vars.id) });
    },
  });
}

export interface WarehouseRow {
  id: number;
  supplier_id: number | null;
  supplier_name?: string | null;
  name: string;
  address?: string | null;
  is_default: boolean;
  status: number;
}

export function useWarehouses(supplierId?: string) {
  return useQuery({
    queryKey: ["admin", "warehouses", supplierId ?? "all"],
    queryFn: async () => {
      const qs = supplierId ? `?supplier_id=${encodeURIComponent(supplierId)}` : "";
      const res = await queryFetch<{ data: WarehouseRow[] }>(`/backend/admin/warehouses${qs}`);
      return res.data;
    },
  });
}

export function useCreateWarehouse() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; supplier_id?: number | null; address?: string; is_default?: boolean }) => {
      const res = await queryFetch<{ data: WarehouseRow }>("/backend/admin/warehouses", {
        method: "POST",
        body: JSON.stringify(payload),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "warehouses"] });
    },
  });
}

export function usePurchaseOrderPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      id: number;
      amount: number;
      method?: string;
      reference?: string;
      paid_at?: string;
      note?: string;
    }) => {
      const res = await queryFetch<{ data: PurchaseOrderRow }>(
        `/backend/admin/purchase-orders/${vars.id}/payments`,
        {
          method: "POST",
          body: JSON.stringify({
            amount: vars.amount,
            method: vars.method,
            reference: vars.reference,
            paid_at: vars.paid_at,
            note: vars.note,
          }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.purchaseOrders() });
    },
  });
}

export function useSupplierPurchaseBalance(supplierId: string) {
  return useQuery({
    queryKey: ["admin", "supplier", supplierId, "purchase-balance"],
    enabled: !!supplierId,
    queryFn: async () => {
      const res = await queryFetch<{
        data: { invoices: number; total_purchased: number; total_paid: number; balance: number };
      }>(`/backend/admin/suppliers/${supplierId}/purchase-balance`);
      return res.data;
    },
  });
}

export function useCreateBankAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      name: string;
      bank_name: string;
      account_number?: string;
      iban?: string;
      card_number?: string;
      type?: string;
    }) => {
      const res = await queryFetch<{ data: BankAccountRow }>(
        "/backend/admin/bank-accounts",
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.bankAccounts() });
    },
  });
}

export function useCreateBankTransaction(accountId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      direction: "in" | "out";
      amount: number;
      transaction_date: string;
      reference_number?: string;
      description?: string;
    }) => {
      const res = await queryFetch<{ data: BankTransactionRow }>(
        `/backend/admin/bank-accounts/${accountId}/transactions`,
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
        queryKey: queryKeys.admin.bankTransactions(accountId),
      });
    },
  });
}

export function useCreateInstallment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      orderNumber: string;
      installments: { due_at: string; amount: number; note?: string }[];
    }) => {
      const res = await queryFetch<{ data: unknown }>(
        `/backend/admin/orders/${vars.orderNumber}/installments`,
        {
          method: "POST",
          body: JSON.stringify({ installments: vars.installments }),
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

export function useAddCheque() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      installmentId: number;
      direction: "received" | "issued";
      cheque_number: string;
      bank_name: string;
      branch_name?: string;
      amount: number;
      due_at: string;
      holder_name?: string;
      note?: string;
    }) => {
      const res = await queryFetch<{ data: ChequeRow }>(
        `/backend/admin/installments/${vars.installmentId}/cheques`,
        {
          method: "POST",
          body: JSON.stringify(vars),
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

export function useUpdateChequeStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { chequeId: number; status: string }) => {
      const res = await queryFetch<{ data: ChequeRow }>(
        `/backend/admin/cheques/${vars.chequeId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: vars.status }),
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

/**
 * دانلود PDF فاکتور رسمی — با هدر احراز، از طریق blob
 */
export async function downloadInvoicePdf(invoiceId: number, invoiceNumber: string): Promise<void> {
  const blob = await fetchInvoicePdf(invoiceId);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Invoice-${invoiceNumber}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
