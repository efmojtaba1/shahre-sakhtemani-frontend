"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { PanelLoadState } from "@/components/molecules/dashboard/PanelLoadState";
import { ADMIN_PRINT_ICON_BTN_CLASS } from "@/lib/admin-list-export-styles";
import { normalizeAmountDigits } from "@/lib/i18n/format";
import { phoneDisplayValue } from "@/lib/phone-input-display";
import {
  useAdminExportRequests,
  useUpdateAdminExportRequest,
  type AdminExportRequest,
} from "@/hooks/queries/use-admin-shop-features";

const NOWRAP = "whitespace-nowrap";
const ACTION_BTN_CLASS = `${ADMIN_PRINT_ICON_BTN_CLASS} h-8 w-8 rounded-lg hover:bg-orange-300/15 hover:text-orange-400 dark:hover:bg-orange-300/15`;

type StatusFilter = "all" | "new" | "contacted" | "contracted" | "done" | "rejected";
const STATUS_FILTERS: StatusFilter[] = ["all", "new", "contacted", "contracted", "done", "rejected"];
const STATUS_LABEL: Record<string, { fa: string; cls: string }> = {
  new: { fa: "جدید", cls: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300" },
  contacted: { fa: "تماس گرفته شد", cls: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  contracted: { fa: "قرارداد شد", cls: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" },
  done: { fa: "تکمیل شد", cls: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300" },
  rejected: { fa: "رد شد", cls: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" },
};
const FILTER_LABEL: Record<StatusFilter, string> = {
  all: "همه",
  new: "جدید",
  contacted: "تماس گرفته شد",
  contracted: "قرارداد شد",
  done: "تکمیل شد",
  rejected: "رد شد",
};
const SALE_TYPE_LABEL: Record<string, string> = { wholesale: "عمده", retail: "خرده" };

function StatusBadge({ status }: { status: string | null }) {
  const st = STATUS_LABEL[status ?? "new"] ?? STATUS_LABEL.new;
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold ${st.cls}`}>
      {st.fa}
    </span>
  );
}

export default function AdminExportRequestsPanel() {
  const { formatDateTime, locale } = useLocale();
  const { data: rows = [], isLoading, isError, refetch } = useAdminExportRequests();
  const update = useUpdateAdminExportRequest();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [editing, setEditing] = useState<AdminExportRequest | null>(null);
  const [editStatus, setEditStatus] = useState("new");
  const [editNote, setEditNote] = useState("");
  const [editError, setEditError] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== "all" && (r.status ?? "new") !== statusFilter) return false;
      if (!q) return true;
      return [r.company, r.phone, r.product, r.country, r.customs_port, r.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rows, searchQuery, statusFilter]);

  function startEdit(row: AdminExportRequest) {
    setEditing(row);
    setEditStatus(row.status ?? "new");
    setEditNote(row.admin_note ?? "");
    setEditError("");
  }

  async function saveEdit() {
    if (!editing) return;
    setEditError("");
    try {
      await update.mutateAsync({ id: editing.id, status: editStatus, admin_note: editNote.trim() || undefined });
      setEditing(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "خطا در ذخیره");
    }
  }

  const columns = [
    {
      key: "id",
      header: "#",
      align: "center" as const,
      className: `w-[5%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminExportRequest) => <span className="num text-ink-muted">{r.id}</span>,
    },
    {
      key: "company",
      header: "شرکت / مشتری",
      align: "start" as const,
      className: `w-[16%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminExportRequest) => (
        <span className="block truncate" title={r.company ?? ""}>
          {r.company || "—"}
        </span>
      ),
    },
    {
      key: "product",
      header: "کالا",
      align: "start" as const,
      className: `w-[18%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminExportRequest) => (
        <span className="block truncate text-orange-300" title={r.product ?? ""}>
          {r.product || "—"}
          {r.tonnage ? <span className="text-ink-muted"> ({r.tonnage})</span> : null}
        </span>
      ),
    },
    {
      key: "dest",
      header: "مقصد",
      align: "start" as const,
      className: `hidden w-[14%] lg:table-cell ${NOWRAP}`,
      render: (r: AdminExportRequest) => (
        <span className="block truncate">
          {[r.country, r.customs_port].filter(Boolean).join(" / ") || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "تلفن",
      align: "center" as const,
      className: `hidden w-[12%] !px-2 md:table-cell ${NOWRAP}`,
      render: (r: AdminExportRequest) => (
        <span dir="ltr" className="num inline-block whitespace-nowrap">
          {r.phone ? phoneDisplayValue(normalizeAmountDigits(r.phone), locale) : "—"}
        </span>
      ),
    },
    {
      key: "sale_type",
      header: "نوع فروش",
      align: "center" as const,
      className: `hidden w-[8%] lg:table-cell ${NOWRAP}`,
      render: (r: AdminExportRequest) => SALE_TYPE_LABEL[r.sale_type ?? ""] ?? "—",
    },
    {
      key: "status",
      header: "وضعیت",
      align: "center" as const,
      className: `w-[11%] max-lg:px-2 ${NOWRAP}`,
      render: (r: AdminExportRequest) => <StatusBadge status={r.status} />,
    },
    {
      key: "created",
      header: "تاریخ",
      align: "center" as const,
      className: `hidden w-[8%] xl:table-cell ${NOWRAP}`,
      render: (r: AdminExportRequest) =>
        r.created_at ? (
          <span className="num text-xs text-ink-muted">
            {formatDateTime ? formatDateTime(r.created_at) : r.created_at}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "actions",
      header: "عملیات",
      align: "center" as const,
      className: `w-[7%] !px-1 max-lg:!px-1 ${NOWRAP}`,
      render: (r: AdminExportRequest) => (
        <div className="flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => startEdit(r)}
            className={ACTION_BTN_CLASS}
            title="ویرایش وضعیت"
            aria-label="ویرایش وضعیت"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </button>
          <a
            href={`tel:${normalizeAmountDigits(r.phone ?? "")}`}
            className={ACTION_BTN_CLASS}
            title="تماس با مشتری"
            aria-label="تماس با مشتری"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z" />
            </svg>
          </a>
        </div>
      ),
    },
  ];

  return (
    <PanelLoadState
      fill
      isLoading={isLoading}
      isError={isError}
      hasData={rows.length > 0}
      onRetry={() => refetch()}
      errorMessageKey="common.error"
    >
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            درخواست‌های صادرات
          </h2>
        </div>
        <div className="shrink-0">
          <AdminPanelSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="جستجوی شرکت / کالا / مقصد / تلفن..."
            trailing={
              <AdminPanelSearchStatusFilters
                filters={STATUS_FILTERS}
                value={statusFilter}
                onChange={setStatusFilter}
                getLabel={(f) => FILTER_LABEL[f]}
                ariaLabel="فیلتر وضعیت"
              />
            }
          />
        </div>
        <AdminListWithScrollbarRail
          snapOnMobile
          scrollableX
          contentKey={`export-requests-${filtered.length}`}
        >
          <DataTable
            columns={columns}
            data={filtered}
            emptyMessage="درخواست صادراتی ثبت نشده است"
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
            tableClassName="min-w-0 w-full table-fixed lg:min-w-[52rem]"
          />
        </AdminListWithScrollbarRail>
      </div>

      {editing ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px] sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="ویرایش درخواست صادرات"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="mb-4 font-dana-demibold text-base text-zinc-800 dark:text-white">
              درخواست #{editing.id} — {editing.company || "بدون نام"}
            </h2>
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">وضعیت</span>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                >
                  {STATUS_FILTERS.filter((s) => s !== "all").map((s) => (
                    <option key={s} value={s}>
                      {FILTER_LABEL[s]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">
                  یادداشت ادمین (اختیاری)
                </span>
                <textarea
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-gray-200 bg-white p-3 text-sm text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                />
              </label>
              {editError ? <p className="text-sm font-dana text-red-500">{editError}</p> : null}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-dana text-zinc-600 transition-colors hover:bg-gray-50 dark:border-white/10 dark:text-zinc-300 dark:hover:bg-white/5"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={() => void saveEdit()}
                  disabled={update.isPending}
                  className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-dana-demibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {update.isPending ? "در حال ذخیره…" : "ذخیره"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </PanelLoadState>
  );
}
