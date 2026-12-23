"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, formatAmountDigits } from "@/lib/i18n/format";
import {
  useAdminShippingRequests,
  useCancelShippingRequest,
  useQuoteShippingRequest,
  type AdminShippingRequest,
  type AdminShippingRequestStatus,
} from "@/hooks/queries/use-admin-shipping";

type StatusFilter = "all" | AdminShippingRequestStatus;

/** ترتیب فیلترها: بازها اول تا ادمین سریع‌تر اقدام کند */
const STATUS_FILTERS: readonly StatusFilter[] = [
  "all",
  "pending",
  "quoted",
  "accepted",
  "paid",
  "expired",
  "canceled",
];

const STATUS_LABEL_KEY: Record<AdminShippingRequestStatus, string> = {
  pending: "admin.shippingRequests.statusPending",
  quoted: "admin.shippingRequests.statusQuoted",
  accepted: "admin.shippingRequests.statusAccepted",
  paid: "admin.shippingRequests.statusPaid",
  expired: "admin.shippingRequests.statusExpired",
  canceled: "admin.shippingRequests.statusCanceled",
};

/** رنگ نشان وضعیت — مطابق ShippingRequestStatus::color() بک‌اند */
const STATUS_BADGE_CLASS: Record<string, string> = {
  gray: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  orange: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
  green: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  red: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

/** وضعیت‌هایی که ادمین می‌تواند برایشان کرایه اعلام/اصلاح کند */
const QUOTABLE_STATUSES: AdminShippingRequestStatus[] = ["pending", "quoted", "expired"];

/**
 * صف درخواست‌های استعلام کرایهٔ باربری (فاز ۴).
 *
 * هر ردیف یک مرسولهٔ سنگین/حجمی بدون نرخ ثابت است. ادمین کرایه را اعلام
 * می‌کند (لینک پرداخت برای فروشنده ساخته می‌شود تا مشتری مستقیم به کیف پول او
 * واریز کند) یا درخواست را لغو می‌کند.
 */
export function AdminShippingRequestsPanel() {
  const { t, locale, formatDateTime } = useLocale();

  const [status, setStatus] = useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [quoting, setQuoting] = useState<AdminShippingRequest | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isError, refetch } = useAdminShippingRequests({
    status: status === "all" ? "" : status,
    search,
    page,
  });

  const rows = data?.data ?? [];
  const meta = data?.meta;
  const counts = data?.counts ?? {};
  const totalAll = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const lastPage = meta?.last_page ?? 1;
  const total = meta?.total ?? rows.length;

  const cancelRequest = useCancelShippingRequest();

  const statusLabel = (filter: StatusFilter) =>
    filter === "all"
      ? t("admin.shippingRequests.all")
      : t(STATUS_LABEL_KEY[filter]);

  const statusCount = (filter: StatusFilter) =>
    filter === "all" ? totalAll : (counts[filter] ?? 0);

  const formatToman = (value: number) =>
    formatAmountDigits(value, locale);

  async function handleCancel(request: AdminShippingRequest) {
    if (!window.confirm(t("admin.shippingRequests.confirmCancel"))) return;
    setActionError("");
    try {
      await cancelRequest.mutateAsync({ id: request.id });
      toast.success(t("admin.shippingRequests.canceled"));
    } catch (err) {
      const message = toApiError(err).message;
      setActionError(message);
      toast.error(message);
    }
  }

  const columns = [
    {
      key: "order",
      header: t("admin.shippingRequests.colOrder"),
      align: "start" as const,
      className: "whitespace-nowrap",
      render: (r: AdminShippingRequest) =>
        r.order_number ? (
          <Link
            href={`/admin/orders/${encodeURIComponent(r.order_number)}`}
            className="num font-dana-medium text-orange-600 hover:underline dark:text-orange-300"
          >
            {r.order_number}
          </Link>
        ) : (
          <span className="num">#{ensureDigitsForLocale(String(r.order_id), locale)}</span>
        ),
    },
    {
      key: "supplier",
      header: t("admin.shippingRequests.colSupplier"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (r: AdminShippingRequest) => r.supplier_name ?? "—",
    },
    {
      key: "class",
      header: t("admin.shippingRequests.colClass"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (r: AdminShippingRequest) => (
        <div className="flex flex-col items-center gap-0.5 text-xs">
          <span>{r.shipping_class_label ?? "—"}</span>
          {r.billable_weight !== null && (
            <span className="text-zinc-400 dark:text-zinc-500">
              {ensureDigitsForLocale(String(r.billable_weight), locale)}{" "}
              {t("admin.shippingRequests.kg")}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "destination",
      header: t("admin.shippingRequests.colDestination"),
      align: "start" as const,
      className: "min-w-[11rem]",
      render: (r: AdminShippingRequest) => (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="text-zinc-700 dark:text-white">{r.destination || "—"}</span>
          {r.receiver && (
            <span className="text-zinc-400 dark:text-zinc-500">
              {r.receiver.name ?? "—"}
              {r.receiver.phone && (
                <span className="num" dir="ltr">
                  {" "}
                  — {r.receiver.phone}
                </span>
              )}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "quoted",
      header: t("admin.shippingRequests.colQuoted"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (r: AdminShippingRequest) => (
        <div className="flex flex-col items-center gap-0.5 text-xs">
          {r.quoted_cost !== null ? (
            <span className="tabular-nums font-dana-medium text-zinc-700 dark:text-white">
              {formatToman(r.quoted_cost)}
            </span>
          ) : r.estimated_cost !== null ? (
            <span className="tabular-nums text-zinc-400 dark:text-zinc-500">
              ~ {formatToman(r.estimated_cost)}
            </span>
          ) : (
            <span>—</span>
          )}
          {r.shipping_company && (
            <span className="text-zinc-400 dark:text-zinc-500">{r.shipping_company}</span>
          )}
          {r.pay_link && (
            <span className="text-[10px] text-zinc-400 dark:text-zinc-500">
              {r.pay_link.status === "paid"
                ? t("admin.shippingRequests.payLinkPaid")
                : t("admin.shippingRequests.payLinkPending")}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: t("admin.shippingRequests.colStatus"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (r: AdminShippingRequest) => (
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-dana-medium ${
            STATUS_BADGE_CLASS[r.status_color] ?? STATUS_BADGE_CLASS.gray
          }`}
        >
          {t(STATUS_LABEL_KEY[r.status])}
        </span>
      ),
    },
    {
      key: "created",
      header: t("admin.shippingRequests.colCreated"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (r: AdminShippingRequest) => (
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          {r.created_at ? formatDateTime(r.created_at) : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("admin.shippingRequests.colActions"),
      align: "center" as const,
      className: "w-[13rem] min-w-[13rem] max-lg:w-[11rem] max-lg:min-w-[11rem]",
      render: (r: AdminShippingRequest) => {
        const canQuote = QUOTABLE_STATUSES.includes(r.status);
        const canCancel = r.status !== "paid" && r.status !== "canceled";
        if (!canQuote && !canCancel) {
          return <span className="text-xs text-zinc-400">—</span>;
        }
        return (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {canQuote && (
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setQuoting(r);
                }}
                className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-dana-medium text-white hover:bg-orange-600"
              >
                {r.status === "pending"
                  ? t("admin.shippingRequests.quoteAction")
                  : t("admin.shippingRequests.editQuoteAction")}
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => void handleCancel(r)}
                disabled={cancelRequest.isPending}
                className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-dana-medium text-red-500 hover:bg-red-50 disabled:opacity-60 dark:border-red-500/40 dark:hover:bg-red-500/10"
              >
                {t("admin.shippingRequests.cancelAction")}
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.shippingRequests.title")}
          </h2>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            {t("admin.shippingRequests.subtitle")}
          </p>
        </div>
        <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-dana-medium text-orange-700 dark:bg-orange-500/15 dark:text-orange-300">
          {t("admin.shippingRequests.countLabel", {
            count: ensureDigitsForLocale(String(total), locale),
          })}
        </span>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchInput}
          onChange={setSearchInput}
          placeholder={t("admin.shippingRequests.searchPlaceholder")}
          trailing={
            <AdminPanelSearchStatusFilters
              filters={STATUS_FILTERS}
              value={status}
              onChange={(next) => {
                setStatus(next);
                setPage(1);
              }}
              getLabel={(filter) => {
                const count = statusCount(filter);
                return count > 0
                  ? `${statusLabel(filter)} (${ensureDigitsForLocale(String(count), locale)})`
                  : statusLabel(filter);
              }}
              ariaLabel={t("admin.shippingRequests.colStatus")}
              variant="dropdown"
            />
          }
        />
      </div>

      {actionError && <p className="text-xs font-dana text-red-500">{actionError}</p>}

      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : isError ? (
        <div className="space-y-3">
          <p className="font-dana text-red-500">{t("admin.shippingRequests.loadError")}</p>
          <button type="button" onClick={() => refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
            {t("admin.shippingRequests.retry")}
          </button>
        </div>
      ) : (
        <AdminListWithScrollbarRail
          contentKey={`${status}-${search}-${page}-${rows.length}`}
          scrollableX
          snapOnMobile
        >
          <DataTable
            columns={columns}
            data={rows}
            dir="rtl"
            scrollable={false}
            stickyHeader
            keepHeaderWhenEmpty
            emptyMessage={
              search.trim()
                ? t("common.noData")
                : t("admin.shippingRequests.empty")
            }
            fillHeightWhenEmpty
            wrapperClassName="rounded-none border-0"
            tableClassName="min-w-full"
          />
        </AdminListWithScrollbarRail>
      )}

      {!isLoading && !isError && lastPage > 1 && (
        <div className="flex shrink-0 items-center gap-3 text-sm font-dana">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
          >
            {t("admin.shipping.prev")}
          </button>
          <span className="text-zinc-500">
            {t("admin.shipping.pageOf", {
              page: ensureDigitsForLocale(String(page), locale),
              lastPage: ensureDigitsForLocale(String(lastPage), locale),
            })}
          </span>
          <button
            type="button"
            disabled={page >= lastPage}
            onClick={() => setPage((p) => p + 1)}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} disabled:opacity-50`}
          >
            {t("admin.shipping.next")}
          </button>
        </div>
      )}

      {quoting && (
        <AdminShippingQuoteModal
          request={quoting}
          onClose={() => setQuoting(null)}
        />
      )}
    </div>
  );
}

/**
 * مودال اعلام/اصلاح کرایهٔ باربری — مبلغ کرایه، نام باربری و توضیحات.
 * با ثبت، لینک پرداخت برای مشتری ساخته و وضعیت درخواست «کرایه اعلام شد» می‌شود.
 */
function AdminShippingQuoteModal({
  request,
  onClose,
}: {
  request: AdminShippingRequest;
  onClose: () => void;
}) {
  const { t, locale } = useLocale();
  const quote = useQuoteShippingRequest();
  const [quotedCost, setQuotedCost] = useState(
    request.quoted_cost !== null ? Math.round(request.quoted_cost) : 0,
  );
  const [shippingCompany, setShippingCompany] = useState(request.shipping_company ?? "");
  const [note, setNote] = useState(request.note ?? "");
  const [adminNote, setAdminNote] = useState(request.admin_note ?? "");
  const [error, setError] = useState("");

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !quote.isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [onClose, quote.isPending]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (quotedCost <= 0) {
      setError(t("admin.shippingRequests.errQuotedCost"));
      return;
    }
    setError("");
    try {
      await quote.mutateAsync({
        id: request.id,
        quoted_cost: quotedCost,
        shipping_company: shippingCompany.trim() || null,
        note: note.trim() || null,
        admin_note: adminNote.trim() || null,
      });
      toast.success(t("admin.shippingRequests.quoted"));
      onClose();
    } catch (err) {
      setError(toApiError(err).message);
    }
  }

  const orderLabel = request.order_number ?? `#${request.order_id}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.shippingRequests.quoteTitle")}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        aria-label={t("common.close")}
        onClick={() => {
          if (!quote.isPending) onClose();
        }}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800"
      >
        <div className="border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3 className="font-dana-demibold text-sm text-zinc-700 dark:text-white">
            {t("admin.shippingRequests.quoteTitle")}
          </h3>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            {t("admin.shippingRequests.quoteFor", { order: orderLabel })}
            {request.supplier_name ? ` — ${request.supplier_name}` : ""}
          </p>
        </div>

        <div className="dropdown-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
          <div className="grid gap-2 rounded-xl bg-gray-50 p-3 text-xs text-zinc-600 dark:bg-zinc-900/60 dark:text-zinc-300 sm:grid-cols-2">
            <p>
              {t("admin.shippingRequests.colWeight")}:{" "}
              <span className="font-dana-medium text-zinc-800 dark:text-white">
                {request.billable_weight !== null
                  ? `${ensureDigitsForLocale(String(request.billable_weight), locale)} ${t("admin.shippingRequests.kg")}`
                  : "—"}
              </span>
            </p>
            <p>
              {t("admin.shippingRequests.colClass")}:{" "}
              <span className="font-dana-medium text-zinc-800 dark:text-white">
                {request.shipping_class_label ?? "—"}
              </span>
            </p>
            <p className="sm:col-span-2">
              {t("admin.shippingRequests.colDestination")}:{" "}
              <span className="font-dana-medium text-zinc-800 dark:text-white">
                {request.destination || "—"}
              </span>
            </p>
            {request.receiver && (
              <p className="sm:col-span-2">
                {request.receiver.name ?? "—"}
                {request.receiver.address ? ` — ${request.receiver.address}` : ""}
              </p>
            )}
          </div>

          <MoneyInput
            label={t("admin.shippingRequests.quotedCost")}
            value={quotedCost}
            onChange={setQuotedCost}
            labelAlign="start"
            compact
            showUnitAdornment={false}
            placeholder={t("common.moneyPlaceholderNoUnit")}
          />

          <Input
            label={t("admin.shippingRequests.shippingCompany")}
            value={shippingCompany}
            onChange={(e) => setShippingCompany(e.target.value)}
            maxLength={100}
          />

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-dana text-zinc-600 dark:text-zinc-300">
              {t("admin.shippingRequests.note")}
            </span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              rows={2}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300 dark:border-white/20 dark:bg-zinc-900 dark:text-white"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-dana text-zinc-600 dark:text-zinc-300">
              {t("admin.shippingRequests.adminNote")}
            </span>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              maxLength={1000}
              rows={2}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300 dark:border-white/20 dark:bg-zinc-900 dark:text-white"
            />
          </label>

          {error && <p className="text-xs font-dana text-red-500">{error}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            disabled={quote.isPending}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={quote.isPending}
            className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {quote.isPending
              ? t("admin.saving")
              : t("admin.shippingRequests.submitQuote")}
          </button>
        </div>
      </form>
    </div>
  );
}
