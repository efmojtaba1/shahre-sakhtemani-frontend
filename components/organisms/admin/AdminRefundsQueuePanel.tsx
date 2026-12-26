"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { ADMIN_FINANCE_UI_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatIntegerDigits } from "@/lib/i18n/format";
import { refundStatusLabel, refundStatusToneClass } from "@/lib/refund-status";
import {
  useAdminRefunds,
  useApprovePendingRefund,
  useRejectPendingRefund,
  type RefundRow,
} from "@/hooks/queries/use-admin-finance";

/** فیلترهای نوع درخواست مرجوعی */
type RefundKindFilter = "all" | "refund" | "exchange";
const REFUND_KIND_FILTERS: readonly RefundKindFilter[] = ["all", "refund", "exchange"];

/** فیلتر وضعیت — این فهرست همه وضعیت ها را دارد، نه فقط در انتظار */
type RefundStatusFilter = "all" | "requested" | "processed" | "rejected";
const REFUND_STATUS_FILTERS: readonly RefundStatusFilter[] = [
  "all",
  "requested",
  "processed",
  "rejected",
];

function refundKindLabel(filter: RefundKindFilter): string {
  if (filter === "refund") return "مرجوعی";
  if (filter === "exchange") return "تعویض";
  return "همه";
}

function refundStatusFilterLabel(filter: RefundStatusFilter): string {
  return filter === "all" ? "همه" : refundStatusLabel(filter);
}

/**
 * فهرست سراسری درخواست های مرجوعی/تعویض مشتری (همه وضعیت ها).
 * کلیک روی هر ردیف فرم مشاهده سفارش را روی تب «اصلاح و مرجوعی» و زیرتب
 * «مرجوعی» باز می کند تا ادیت همان جا انجام شود؛ تایید/رد سریع هم از همین
 * جدول در دسترس است.
 */
export function AdminRefundsQueuePanel() {
  const router = useRouter();
  const { formatDateTime, locale } = useLocale();
  const { data: refunds = [], isLoading } = useAdminRefunds();
  const approve = useApprovePendingRefund();
  const reject = useRejectPendingRefund();

  const [searchQuery, setSearchQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<RefundKindFilter>("all");
  const [statusFilter, setStatusFilter] = useState<RefundStatusFilter>("all");
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [actionError, setActionError] = useState("");

  // جستجو در شماره سفارش، نام/موبایل مشتری و علت؛ فیلتر نوع و وضعیت هم روی همان ردیف ها
  const filteredRefunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return refunds.filter((r) => {
      if (kindFilter !== "all" && (r.kind ?? "refund") !== kindFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      const customer = r.user
        ? `${r.user.first_name ?? ""} ${r.user.last_name ?? ""} ${r.user.phone ?? ""}`
        : "";
      return [r.order?.order_number ?? "", `#${r.order_id}`, customer, r.reason ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [refunds, kindFilter, statusFilter, searchQuery]);

  /** رفتن به فرم سفارش با تب اصلاح/مرجوعی و زیرتب مرجوعی */
  const openOrderRefundTab = (r: RefundRow) => {
    const orderNumber = r.order?.order_number;
    if (!orderNumber) return;
    router.push(
      `/admin/orders/${encodeURIComponent(orderNumber)}?tab=adjustments&sub=refund`
    );
  };

  const columns = [
    {
      key: "order",
      header: "سفارش",
      render: (r: RefundRow) => (
        <button
          type="button"
          dir="ltr"
          onClick={(e) => {
            e.stopPropagation();
            openOrderRefundTab(r);
          }}
          className="num cursor-pointer text-xs font-bold text-orange-500 hover:underline"
        >
          {r.order?.order_number ?? `#${r.order_id}`}
        </button>
      ),
    },
    {
      key: "customer",
      header: "مشتری",
      render: (r: RefundRow) =>
        r.user
          ? `${r.user.first_name ?? ""} ${r.user.last_name ?? ""}`.trim() || r.user.phone || "—"
          : "—",
    },
    {
      key: "kind",
      header: "نوع",
      render: (r: RefundRow) => (r.kind === "exchange" ? "تعویض" : "مرجوعی"),
    },
    {
      key: "items",
      header: "اقلام",
      render: (r: RefundRow) => (
        <span className="text-xs">
          {(r.items ?? [])
            .map((i) => `#${formatIntegerDigits(i.order_item_id, locale)}×${formatIntegerDigits(i.quantity, locale)}`)
            .join("، ") || "—"}
        </span>
      ),
    },
    { key: "reason", header: "علت", render: (r: RefundRow) => r.reason ?? "—" },
    {
      key: "status",
      header: "وضعیت",
      render: (r: RefundRow) => (
        <span className={`text-xs font-bold ${refundStatusToneClass(r.status)}`}>
          {r.kind === "exchange" ? "تعویض — " : ""}
          {refundStatusLabel(r.status)}
          {r.payout_status === "pending" && (
            <span className="block text-[11px] font-normal text-amber-500">
              در انتظار واریز به مشتری
            </span>
          )}
          {r.payout_status === "paid" && (
            <span className="block text-[11px] font-normal text-emerald-600">
              واریز شد{r.payout_reference ? ` (${r.payout_reference})` : ""}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: RefundRow) => (
        // کلیک دکمه ها نباید ردیف را باز کند
        <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
          {r.status !== "requested" ? (
            <span className="text-xs text-zinc-400">—</span>
          ) : rejectingId === r.id ? (
            <>
              <input
                type="text"
                value={rejectNote}
                onChange={(e) => setRejectNote(e.target.value)}
                placeholder="دلیل رد (اختیاری)"
                className="w-36 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              <div className="flex gap-1">
                <button
                  type="button"
                  disabled={reject.isPending}
                  onClick={() =>
                    reject.mutate(
                      { refundId: r.id, adminNote: rejectNote },
                      {
                        onSuccess: () => {
                          setRejectingId(null);
                          setRejectNote("");
                        },
                        onError: (e: Error) => setActionError(e.message),
                      }
                    )
                  }
                  className="rounded-lg bg-red-500 px-2 py-1 text-xs font-bold text-white disabled:opacity-60"
                >
                  تایید رد
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRejectingId(null);
                    setRejectNote("");
                  }}
                  className="rounded-lg border border-gray-200 px-2 py-1 text-xs dark:border-zinc-600 dark:text-white"
                >
                  انصراف
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={approve.isPending}
                onClick={() => {
                  setActionError("");
                  approve.mutate(r.id, { onError: (e: Error) => setActionError(e.message) });
                }}
                className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white disabled:opacity-60"
              >
                {approve.isPending ? "..." : r.kind === "exchange" ? "تایید تعویض" : "تایید و استرداد"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRejectingId(r.id);
                  setRejectNote("");
                }}
                className="rounded-lg border border-red-300 px-2 py-1 text-xs font-bold text-red-500"
              >
                رد
              </button>
            </>
          )}
        </div>
      ),
    },
    {
      key: "date",
      header: "زمان",
      render: (r: RefundRow) => formatDateTime(r.created_at),
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_FINANCE_UI_CLASS} admin-refunds-ui flex min-h-0 flex-1 flex-col gap-3`}>
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-morabba-medium text-lg text-zinc-700 dark:text-white">درخواست‌های مرجوعی</h1>
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
          {formatIntegerDigits(filteredRefunds.length, locale)} درخواست
        </span>
      </div>
      <AdminPanelSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="جستجوی سفارش، مشتری یا علت..."
        trailing={
          <>
            <AdminPanelSearchStatusFilters
              filters={REFUND_KIND_FILTERS}
              value={kindFilter}
              onChange={setKindFilter}
              getLabel={refundKindLabel}
              ariaLabel="نوع درخواست"
            />
            <AdminPanelSearchStatusFilters
              filters={REFUND_STATUS_FILTERS}
              value={statusFilter}
              onChange={setStatusFilter}
              getLabel={refundStatusFilterLabel}
              ariaLabel="وضعیت درخواست"
              variant="dropdown"
            />
          </>
        }
      />
      {actionError && <p className="text-xs font-dana text-red-500">{actionError}</p>}
      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : (
        <AdminListWithScrollbarRail contentKey={`refunds-${kindFilter}-${statusFilter}-${searchQuery}-${filteredRefunds.length}`}>
          <DataTable<RefundRow>
            columns={columns}
            data={filteredRefunds}
            emptyMessage="درخواست مرجوعی با این فیلترها وجود ندارد."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            onRowClick={openOrderRefundTab}
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
