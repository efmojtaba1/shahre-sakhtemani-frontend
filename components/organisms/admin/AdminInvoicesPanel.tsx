"use client";

import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useCancelInvoice,
  useInvoices,
  downloadInvoicePdf,
  type OfficialInvoiceRow,
} from "@/hooks/queries/use-admin-finance";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  issued: { label: "صادرشده", cls: "text-emerald-600" },
  cancelled: { label: "ابطال‌شده", cls: "text-red-500" },
  refunded: { label: "مرجوع‌شده", cls: "text-amber-500" },
};

/**
 * پنل فاکتورهای رسمی — فاز ۵: لیست، ابطال با سند معکوس و دانلود PDF
 */
export function AdminInvoicesPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const [search, setSearch] = useState("");
  const { data: rows = [], isLoading } = useInvoices(search || undefined);
  const cancel = useCancelInvoice();
  const [cancelTarget, setCancelTarget] = useState<OfficialInvoiceRow | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pdfBusy, setPdfBusy] = useState<number | null>(null);

  const handlePdf = async (r: OfficialInvoiceRow) => {
    setPdfBusy(r.id);
    try {
      await downloadInvoicePdf(r.id, r.invoice_number);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در دریافت PDF");
    } finally {
      setPdfBusy(null);
    }
  };

  const submitCancel = () => {
    if (!cancelTarget) return;
    if (!reason.trim()) {
      setError("علت ابطال الزامی است.");
      return;
    }
    cancel.mutate(
      { id: cancelTarget.id, reason: reason.trim() },
      {
        onSuccess: () => {
          setCancelTarget(null);
          setReason("");
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const columns = [
    {
      key: "number",
      header: "شماره فاکتور",
      render: (r: OfficialInvoiceRow) => <span dir="ltr">{r.invoice_number}</span>,
    },
    {
      key: "serial",
      header: "سریال",
      render: (r: OfficialInvoiceRow) => (
        <span dir="ltr">#{r.serial_number}</span>
      ),
    },
    { key: "buyer", header: "خریدار", render: (r: OfficialInvoiceRow) => r.buyer_full_name },
    {
      key: "national",
      header: "کد ملی",
      render: (r: OfficialInvoiceRow) => (
        <span dir="ltr">{r.buyer_national_code}</span>
      ),
    },
    {
      key: "final",
      header: "مبلغ نهایی",
      render: (r: OfficialInvoiceRow) => <span dir="ltr">{formatMoney(r.final_amount)}</span>,
    },
    {
      key: "tax",
      header: "مالیات",
      render: (r: OfficialInvoiceRow) => (
        <span dir="ltr" className="text-xs">
          {formatMoney(r.tax_amount)} ({r.tax_rate}%)
        </span>
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r: OfficialInvoiceRow) => {
        const s = STATUS_LABELS[r.status] ?? { label: r.status, cls: "" };
        return <span className={`text-xs font-dana-medium ${s.cls}`}>{s.label}</span>;
      },
    },
    { key: "date", header: "تاریخ صدور", render: (r: OfficialInvoiceRow) => formatDateTime(r.created_at) },
    {
      key: "actions",
      header: "عملیات",
      render: (r: OfficialInvoiceRow) => (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pdfBusy === r.id}
            onClick={() => handlePdf(r)}
            className="rounded-lg bg-gray-100 px-2 py-1 text-xs font-dana text-zinc-700 hover:bg-gray-200 disabled:opacity-50 dark:bg-zinc-700 dark:text-white"
          >
            {pdfBusy === r.id ? "…" : "PDF"}
          </button>
          {r.status === "issued" && (
            <Button
              variant="ghost"
              className="!py-1 !px-2 !text-xs !text-red-500"
              disabled={cancel.isPending}
              onClick={() => {
                setCancelTarget(r);
                setReason("");
                setError("");
              }}
            >
              ابطال
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          فاکتورهای رسمی
        </h2>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو: شماره فاکتور / خریدار / کد ملی"
          className="w-64 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
        />
      </div>

      {cancelTarget && (
        <div className="shrink-0 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            ابطال فاکتور <span dir="ltr">{cancelTarget.invoice_number}</span> — این عملیات
            سند معکوس حسابداری ثبت می‌کند و برگشت‌ناپذیر است.
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="علت ابطال (الزامی)"
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <Button
              className="!py-1.5 !px-4 !text-xs !bg-red-500"
              disabled={cancel.isPending}
              onClick={submitCancel}
            >
              {cancel.isPending ? "در حال ابطال…" : "ابطال قطعی"}
            </Button>
            <Button
              variant="ghost"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setCancelTarget(null)}
            >
              انصراف
            </Button>
          </div>
          {error && <p className="mt-2 text-xs font-dana text-red-500">{error}</p>}
        </div>
      )}

      {isLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`invoices-${rows.length}-${search}`}>
          <DataTable<OfficialInvoiceRow>
            columns={columns}
            data={rows}
            emptyMessage="فاکتور رسمی صادر نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
