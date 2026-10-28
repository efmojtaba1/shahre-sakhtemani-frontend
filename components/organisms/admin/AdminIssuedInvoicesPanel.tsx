"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { Button } from "@/components/atoms/Button";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import { useAdminOrders } from "@/hooks/queries/use-admin-panel";
import {
  downloadInvoicePdf,
  useCancelInvoice,
  useInvoices,
  useProformaAction,
  useProformas,
  type OfficialInvoiceRow,
} from "@/hooks/queries/use-admin-finance";
import type { ProformaRow } from "@/types/admin-accounting";
import type { MockAdminOrder } from "@/data/mock-panel-data";

type IssuedKind = "official" | "normal" | "proforma";
type IssuedKindFilter = "all" | IssuedKind;

interface IssuedInvoiceRow {
  id: string;
  kind: IssuedKind;
  number: string;
  customer: string;
  amount: number;
  status: string;
  /** ISO یا Y-m-d — مقایسه بازه با slice(0,10) */
  date: string;
  invoice?: OfficialInvoiceRow;
  proforma?: ProformaRow;
}

const KIND_FILTERS: IssuedKindFilter[] = ["all", "official", "normal", "proforma"];

const KIND_BADGE_CLASS: Record<IssuedKind, string> = {
  official:
    "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  normal: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  proforma:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
};

/** رنگ بج وضعیت — کلید: وضعیت خام فاکتور رسمی/پیش‌فاکتور/سفارش */
const STATUS_BADGE_CLASS: Record<string, string> = {
  // فاکتور رسمی
  issued:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  // پیش‌فاکتور
  draft: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  sent: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  approved:
    "bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300",
  converted:
    "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  expired:
    "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  // سفارش
  pending:
    "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/20 dark:text-yellow-300",
  on_hold:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  processing:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  shipped:
    "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300",
  delivered:
    "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  completed:
    "bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-300",
  // مشترک
  canceled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
  refunded:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  failed: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
};

const STATUS_BADGE_FALLBACK_CLASS =
  "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300";

function statusBadgeClass(status: string): string {
  return STATUS_BADGE_CLASS[status] ?? STATUS_BADGE_FALLBACK_CLASS;
}

/** پیش‌فاکتور فقط در وضعیت پیش‌نویس/ارسال‌شده قابل تبدیل است */
function proformaCanConvert(status: string): boolean {
  return status === "draft" || status === "sent";
}

function proformaCanCancel(status: string): boolean {
  return status !== "converted" && status !== "cancelled";
}

/**
 * فاکتورهای صادر شده — لیست یکپارچهٔ فاکتورهای رسمی، عادی (سفارش‌های بدون
 * فاکتور رسمی) و پیش‌فاکتورها با جستجو، فیلتر نوع و بازهٔ تاریخ شمسی.
 */
export function AdminIssuedInvoicesPanel() {
  const { t, locale, formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();

  const orders = useAdminOrders();
  const invoices = useInvoices();
  const proformas = useProformas();

  const cancelInvoice = useCancelInvoice();
  const proformaAction = useProformaAction();

  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<IssuedKindFilter>("all");
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [pdfBusy, setPdfBusy] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OfficialInvoiceRow | null>(
    null
  );
  const [cancelReason, setCancelReason] = useState("");
  const [actionError, setActionError] = useState("");

  // مودال بازهٔ تاریخ: بستن با Escape + قفل اسکرول پس‌زمینه
  useEffect(() => {
    if (!dateRangeOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setDateRangeOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [dateRangeOpen]);

  const isLoading =
    orders.isLoading || invoices.isLoading || proformas.isLoading;
  const isError = orders.isError && invoices.isError && proformas.isError;

  const invoiceRows = invoices.data ?? [];
  const proformaRows = proformas.data ?? [];
  const orderRows = orders.data ?? [];

  const mergedRows = useMemo<IssuedInvoiceRow[]>(() => {
    // شماره سفارش‌هایی که فاکتور رسمی دارند — از لیست «عادی» حذف می‌شوند
    const officialOrderNumbers = new Set(
      invoiceRows
        .map((inv) => inv.order?.order_number)
        .filter((n): n is string => Boolean(n))
    );

    const official: IssuedInvoiceRow[] = invoiceRows.map((inv) => ({
      id: `official-${inv.id}`,
      kind: "official" as const,
      number: inv.invoice_number,
      customer: inv.buyer_full_name || inv.buyer_phone || "—",
      amount: inv.final_amount,
      status: inv.status,
      date: inv.created_at,
      invoice: inv,
    }));

    const proformaList: IssuedInvoiceRow[] = proformaRows.map((p) => ({
      id: `proforma-${p.id}`,
      kind: "proforma" as const,
      number: p.proforma_number,
      customer: p.buyer_name || p.buyer_phone || "—",
      amount: p.final_amount,
      status: p.status,
      date: p.created_at,
      proforma: p,
    }));

    const normal: IssuedInvoiceRow[] = orderRows
      .filter((o: MockAdminOrder) => !officialOrderNumbers.has(o.order_number))
      .map((o) => ({
        id: `normal-${o.id}`,
        kind: "normal" as const,
        number: o.order_number,
        customer: o.customer,
        amount: o.total,
        status: o.status,
        date: o.created_at,
      }));

    return [...official, ...proformaList, ...normal].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
  }, [invoiceRows, proformaRows, orderRows]);

  const filteredRows = useMemo(() => {
    const q = normalizeAdminSearchText(search);
    return mergedRows.filter((row) => {
      if (kindFilter !== "all" && row.kind !== kindFilter) return false;
      const day = row.date.slice(0, 10);
      if (appliedFrom && day < appliedFrom) return false;
      if (appliedTo && day > appliedTo) return false;
      if (!q) return true;
      const statusLabel = statusLabelFor(row, t);
      const haystack = normalizeAdminSearchText(
        [row.number, row.customer, row.status, statusLabel]
          .filter(Boolean)
          .join(" ")
      );
      return haystack.includes(q);
    });
  }, [mergedRows, kindFilter, appliedFrom, appliedTo, search, t]);

  function kindLabel(kind: IssuedKind): string {
    if (kind === "official") return t("admin.invoiceKindOfficial");
    if (kind === "proforma") return t("admin.invoiceKindProforma");
    return t("admin.invoiceKindNormal");
  }

  function statusLabelFor(
    row: Pick<IssuedInvoiceRow, "kind" | "status">,
    translate: (key: string) => string
  ): string {
    if (row.kind === "normal") {
      const label = translate(`status.${row.status}`);
      return label !== `status.${row.status}` ? label : row.status;
    }
    if (row.kind === "official") {
      if (row.status === "issued") return translate("admin.invoiceStatusIssued");
      if (row.status === "cancelled")
        return translate("admin.invoiceStatusCancelled");
      if (row.status === "refunded")
        return translate("admin.invoiceStatusRefunded");
      return row.status;
    }
    if (row.status === "draft") return translate("admin.invoiceStatusDraft");
    if (row.status === "sent") return translate("admin.invoiceStatusSent");
    if (row.status === "approved")
      return translate("admin.invoiceStatusApproved");
    if (row.status === "converted")
      return translate("admin.invoiceStatusConverted");
    if (row.status === "cancelled")
      return translate("admin.invoiceStatusCancelled");
    return row.status;
  }

  function statusLabel(row: IssuedInvoiceRow): string {
    return statusLabelFor(row, t);
  }

  const handlePdf = async (row: IssuedInvoiceRow) => {
    if (!row.invoice) return;
    setPdfBusy(row.invoice.id);
    try {
      await downloadInvoicePdf(row.invoice.id, row.invoice.invoice_number);
    } catch {
      toast.error(t("admin.invoicePdfError"));
    } finally {
      setPdfBusy(null);
    }
  };

  const submitCancel = () => {
    if (!cancelTarget) return;
    if (!cancelReason.trim()) return;
    cancelInvoice.mutate(
      { id: cancelTarget.id, reason: cancelReason.trim() },
      {
        onSuccess: () => {
          setCancelTarget(null);
          setCancelReason("");
          setActionError("");
          toast.success(t("admin.invoiceCancelSuccess"));
        },
        onError: (e: Error) => setActionError(e.message),
      }
    );
  };

  const runProformaAction = (
    row: IssuedInvoiceRow,
    action: "convert" | "cancel"
  ) => {
    if (!row.proforma) return;
    setActionError("");
    proformaAction.mutate(
      { id: row.proforma.id, action },
      {
        onSuccess: () =>
          toast.success(
            action === "convert"
              ? t("admin.proformaConvertSuccess")
              : t("admin.proformaCancelSuccess")
          ),
        onError: (e: Error) => setActionError(e.message),
      }
    );
  };

  const dateRangeActive = Boolean(appliedFrom || appliedTo);

  const columns = [
    {
      key: "kind",
      header: t("admin.orderChannel"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[18%] max-lg:px-0.5",
      render: (r: IssuedInvoiceRow) => (
        <span
          className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-dana-medium max-lg:px-1.5 max-lg:text-[9px] ${KIND_BADGE_CLASS[r.kind]}`}
        >
          {kindLabel(r.kind)}
        </span>
      ),
    },
    {
      key: "number",
      header: t("admin.orderNumber"),
      align: "start" as const,
      className: "min-w-0 px-1 py-2 whitespace-nowrap",
      render: (r: IssuedInvoiceRow) => (
        <span
          dir="ltr"
          className="inline-block max-w-full truncate text-orange-300 max-lg:max-w-full max-lg:text-xs"
        >
          {r.number}
        </span>
      ),
    },
    {
      key: "customer",
      header: t("admin.customer"),
      align: "start" as const,
      className:
        "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
      render: (r: IssuedInvoiceRow) => (
        <span className="inline-block max-lg:hidden lg:inline">{r.customer}</span>
      ),
    },
    {
      key: "amount",
      header: t("admin.amount"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[22%] max-lg:px-1",
      render: (r: IssuedInvoiceRow) => <span dir="ltr">{formatMoney(r.amount)}</span>,
    },
    {
      key: "status",
      header: t("admin.status"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[18%] max-lg:px-0.5",
      render: (r: IssuedInvoiceRow) => (
        <span
          className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-dana-medium max-lg:px-1.5 max-lg:text-[9px] ${statusBadgeClass(
            r.status
          )}`}
        >
          {statusLabel(r)}
        </span>
      ),
    },
    {
      key: "date",
      header: t("admin.date"),
      align: "center" as const,
      className:
        "min-w-0 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
      render: (r: IssuedInvoiceRow) => (
        <span dir="ltr" className="inline-block tabular-nums">
          {formatDateTime(r.date)}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("common.actions"),
      align: "center" as const,
      className: "min-w-0 whitespace-nowrap max-lg:w-[24%] max-lg:px-0.5",
      render: (r: IssuedInvoiceRow) => {
        if (r.kind === "official" && r.invoice) {
          return (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={pdfBusy === r.invoice.id}
                onClick={() => handlePdf(r)}
                className="rounded-lg bg-gray-100 px-2 py-1 text-xs font-dana text-zinc-700 transition hover:bg-gray-200 disabled:opacity-50 dark:bg-zinc-700 dark:text-white"
              >
                {pdfBusy === r.invoice.id ? "…" : t("admin.invoiceActionPdf")}
              </button>
              {r.invoice.status === "issued" && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelTarget(r.invoice ?? null);
                    setCancelReason("");
                    setActionError("");
                  }}
                  className="rounded-lg px-2 py-1 text-xs font-dana text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  {t("admin.invoiceActionCancel")}
                </button>
              )}
            </div>
          );
        }
        if (r.kind === "proforma" && r.proforma) {
          return (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {proformaCanConvert(r.status) && (
                <button
                  type="button"
                  disabled={proformaAction.isPending}
                  onClick={() => runProformaAction(r, "convert")}
                  className="rounded-lg bg-gray-100 px-2 py-1 text-xs font-dana text-zinc-700 transition hover:bg-gray-200 disabled:opacity-50 dark:bg-zinc-700 dark:text-white"
                >
                  {t("admin.invoiceActionConvert")}
                </button>
              )}
              {proformaCanCancel(r.status) && (
                <button
                  type="button"
                  disabled={proformaAction.isPending}
                  onClick={() => runProformaAction(r, "cancel")}
                  className="rounded-lg px-2 py-1 text-xs font-dana text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10"
                >
                  {t("admin.invoiceActionCancel")}
                </button>
              )}
            </div>
          );
        }
        return <span className="text-gray-400">—</span>;
      },
    },
  ];

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.issuedInvoices")}
        </h2>
      </div>

      <div className="shrink-0 space-y-2">
        <AdminPanelSearchBar
          value={search}
          onChange={setSearch}
          placeholder={t("admin.issuedInvoicesSearchPlaceholder")}
          endAction={
            <button
              type="button"
              aria-expanded={dateRangeOpen}
              aria-label={t("admin.invoiceDateTitle")}
              title={t("admin.invoiceDateTitle")}
              onClick={() => setDateRangeOpen(true)}
              className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                dateRangeActive
                  ? "text-orange-400 dark:text-orange-300"
                  : "text-gray-400 hover:bg-gray-100 hover:text-orange-400 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300"
              }`}
            >
              <Icon name="calendar" className="h-4 w-4" />
            </button>
          }
          trailing={
            <AdminPanelSearchStatusFilters
              filters={KIND_FILTERS}
              value={kindFilter}
              onChange={setKindFilter}
              getLabel={(filter) =>
                filter === "all"
                  ? t("admin.invoiceFilterAll")
                  : kindLabel(filter)
              }
              ariaLabel={t("admin.issuedInvoices")}
            />
          }
        />

        {dateRangeOpen && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-invoice-date-range-title"
          >
            <button
              type="button"
              className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
              aria-label={t("common.close")}
              onClick={() => setDateRangeOpen(false)}
            />
            <div className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
                <h3
                  id="admin-invoice-date-range-title"
                  className="font-dana-demibold text-sm text-zinc-700 dark:text-white"
                >
                  {t("admin.invoiceDateTitle")}
                </h3>
                <button
                  type="button"
                  onClick={() => setDateRangeOpen(false)}
                  className={ADMIN_SECONDARY_ACTION_CLASS}
                >
                  <AdminBackIcon />
                  <span>{t("common.close")}</span>
                </button>
              </div>
              <div className="flex flex-col gap-3 px-4 py-4">
                <AdminLocaleDateField
                  label={t("admin.invoiceDateFrom")}
                  value={fromDate}
                  onChange={setFromDate}
                  compact
                />
                <AdminLocaleDateField
                  label={t("admin.invoiceDateTo")}
                  value={toDate}
                  onChange={setToDate}
                  compact
                />
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
                {dateRangeActive && (
                  <Button
                    variant="ghost"
                    className="!py-1.5 !px-3 !text-xs"
                    onClick={() => {
                      setFromDate("");
                      setToDate("");
                      setAppliedFrom("");
                      setAppliedTo("");
                    }}
                  >
                    {t("admin.invoiceDateClear")}
                  </Button>
                )}
                <Button
                  className="!py-1.5 !px-4 !text-xs"
                  onClick={() => {
                    setAppliedFrom(fromDate);
                    setAppliedTo(toDate);
                    setDateRangeOpen(false);
                  }}
                >
                  {t("admin.invoiceDateApply")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {cancelTarget && (
        <div className="shrink-0 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.invoiceCancelConfirmTitle")}{" "}
            <span dir="ltr">{cancelTarget.invoice_number}</span> —{" "}
            {t("admin.invoiceCancelReverseNote")}
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t("admin.invoiceCancelReasonPlaceholder")}
              className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <Button
              className="!py-1.5 !px-4 !text-xs !bg-red-500"
              disabled={cancelInvoice.isPending || !cancelReason.trim()}
              onClick={submitCancel}
            >
              {cancelInvoice.isPending ? "…" : t("admin.invoiceActionCancel")}
            </Button>
            <Button
              variant="ghost"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setCancelTarget(null)}
            >
              {t("common.cancel")}
            </Button>
          </div>
          {actionError && (
            <p className="mt-2 text-xs font-dana text-red-500">{actionError}</p>
          )}
        </div>
      )}

      {actionError && !cancelTarget && (
        <p className="shrink-0 text-xs font-dana text-red-500">{actionError}</p>
      )}

      <PanelLoadState
        isLoading={isLoading}
        isError={isError}
        hasData={!isError}
        onRetry={() => {
          orders.refetch();
          invoices.refetch();
          proformas.refetch();
        }}
        errorMessageKey="common.error"
      >
        <AdminListWithScrollbarRail
          contentKey={`${kindFilter}-${search}-${appliedFrom}-${appliedTo}-${filteredRows.length}`}
        >
          <DataTable<IssuedInvoiceRow>
            columns={columns}
            data={filteredRows}
            emptyMessage={t("admin.issuedInvoicesEmpty")}
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      </PanelLoadState>
    </div>
  );
}
