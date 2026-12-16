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
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { ADMIN_ACTION_NEUTRAL } from "@/lib/admin-action-button-styles";
import { normalizeAmountDigits } from "@/lib/i18n/format";
import { phoneDisplayValue } from "@/lib/phone-input-display";
import {
  useAdminExportRequests,
  useUpdateAdminExportRequest,
  type AdminExportRequest,
} from "@/hooks/queries/use-admin-shop-features";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { AdminProductNameButton } from "@/components/organisms/admin/AdminProductNameButton";

/** ردیف عملیات: یک دکمه = تمام عرض ستون، چند دکمه = تقسیم مساوی (مثل فرم ویژگی‌ها) */
const ACTIONS_ROW_CLASS = "flex w-full min-w-0 flex-wrap items-center justify-center gap-2 max-lg:gap-1 lg:flex-nowrap";
/** اندازهٔ استاندارد دکمه‌های عملیات: دسکتاپ پیش‌فرض، موبایل فشرده (مثل فرم ویژگی‌ها) */
const ACTION_BTN_CLASS = "admin-action-btn--grow min-w-0 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight";

const TRUNCATE_ONE_LINE = "block max-w-full truncate whitespace-nowrap";

type StatusFilter =
  | "all"
  | "new"
  | "contacted"
  | "contracted"
  | "done"
  | "rejected";

/**
 * ترتیب چیپ‌ها = ترتیب نمایش. در RTL اولین آیتم راست‌ترین است، پس «همه» اول
 * می‌آید تا اولین دکمهٔ نوار جستجو باشد.
 */
const STATUS_FILTERS: StatusFilter[] = [
  "all",
  "new",
  "contacted",
  "contracted",
  "done",
  "rejected",
];

const FILTER_LABEL: Record<StatusFilter, string> = {
  all: "همه",
  new: "جدید",
  contacted: "تماس گرفته شد",
  contracted: "قرارداد شد",
  done: "تکمیل شد",
  rejected: "رد شد",
};

const SALE_TYPE_LABEL: Record<string, string> = {
  wholesale: "عمده",
  retail: "خرده",
};

/**
 * عرض ستون‌ها با درصد ثابت + `table-fixed` روی جدول (هم‌الگوی لیست محصولات):
 *
 * - موبایل: شرکت ۴۰٪ · کالا ۳۵٪ · وضعیت ۲۵٪ — بقیه پنهان؛ ردیف برای ویرایش
 *   کلیک‌شدنی است تا در موبایل هم شود (ستون عملیات زیر `lg` پنهان است).
 * - `lg`: شرکت ۲۵ · کالا ۲۱ · مقصد ۱۴ · تلفن ۱۲ · نوع فروش ۱۰ · وضعیت ۱۱ · عملیات ۷ = ۱۰۰
 * - `xl`: با اضافه‌شدن تاریخ: ۲۲ · ۱۹ · ۱۲ · ۱۱ · ۹ · ۱۰ · ۱۰ · ۷ = ۱۰۰
 *
 * مجموع هر بریک‌پوینت دقیقاً ۱۰۰٪ است تا `table-fixed` فضای اضافه را بین
 * ستون‌ها پخش نکند و ستون آخر از قاب بیرون نزند.
 */
const COL_COMPANY =
  "max-lg:w-[40%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:px-2 lg:w-[25%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:!ps-4 xl:w-[22%]";
const COL_PRODUCT =
  "max-lg:w-[35%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:px-2 lg:w-[21%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap xl:w-[19%]";
const COL_DEST =
  "hidden lg:table-cell lg:w-[14%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap xl:w-[12%]";
const COL_PHONE =
  "hidden text-center lg:table-cell lg:w-[12%] lg:whitespace-nowrap xl:w-[11%]";
const COL_SALE =
  "hidden text-center lg:table-cell lg:w-[10%] lg:whitespace-nowrap xl:w-[9%]";
const COL_STATUS =
  "text-center max-lg:w-[25%] max-lg:min-w-0 max-lg:overflow-hidden max-lg:px-2 lg:w-[11%] lg:whitespace-nowrap xl:w-[10%]";
const COL_DATE = "hidden xl:table-cell xl:w-[10%] xl:whitespace-nowrap";
// عرض ستون ثابت: دکمه‌ها با grow بین خودشان تقسیم می‌کنند و لبهٔ آخر با
// پدینگ ۲۰px از بوردر جدول می‌ماند
const COL_ACTIONS =
  "hidden lg:table-cell lg:w-[11rem] lg:min-w-[11rem] lg:max-w-[11rem] lg:px-1";

function statusKey(status: string | null): StatusFilter {
  return status && status in FILTER_LABEL && status !== "all"
    ? (status as StatusFilter)
    : "new";
}

export default function AdminExportRequestsPanel() {
  const { t, formatDateTime, locale } = useLocale();
  const { data: rows = [], isLoading, isError, refetch } =
    useAdminExportRequests();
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
      if (statusFilter !== "all" && statusKey(r.status) !== statusFilter)
        return false;
      if (!q) return true;
      return [
        r.company,
        r.phone,
        r.product,
        r.country,
        r.customs_port,
        r.description,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [rows, searchQuery, statusFilter]);

  const emptyMessage =
    rows.length === 0
      ? "هنوز درخواست صادراتی ثبت نشده است"
      : "درخواستی مطابق جستجو یا فیلتر یافت نشد";

  function startEdit(row: AdminExportRequest) {
    setEditing(row);
    setEditStatus(statusKey(row.status));
    setEditNote(row.admin_note ?? "");
    setEditError("");
  }

  async function saveEdit() {
    if (!editing) return;
    setEditError("");
    try {
      await update.mutateAsync({
        id: editing.id,
        status: editStatus,
        admin_note: editNote.trim() || undefined,
      });
      setEditing(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "خطا در ذخیره");
    }
  }

  const columns = [
    {
      key: "company",
      header: "شرکت / مشتری",
      align: "start" as const,
      className: COL_COMPANY,
      render: (r: AdminExportRequest) => (
        <span
          title={r.company ?? ""}
          className={`text-zinc-700 dark:text-white ${TRUNCATE_ONE_LINE}`}
        >
          {r.company || "—"}
        </span>
      ),
    },
    {
      key: "product",
      header: "کالا",
      align: "start" as const,
      className: COL_PRODUCT,
      render: (r: AdminExportRequest) => (
        <span title={r.product ?? ""} className={TRUNCATE_ONE_LINE}>
          {/* همان مودال اطلاعات محصول صندوق فروش که در فرم استعلام ها باز می شود */}
          <AdminProductNameButton
            name={r.product}
            items={r.items}
            className="inline-block max-w-[70%] align-bottom"
          />
          {r.tonnage ? (
            <span className="text-gray-500 dark:text-gray-400">
              {" "}
              ({r.tonnage})
            </span>
          ) : null}
        </span>
      ),
    },
    {
      key: "dest",
      header: "مقصد",
      align: "start" as const,
      className: COL_DEST,
      render: (r: AdminExportRequest) => (
        <span title={r.country ?? ""} className={TRUNCATE_ONE_LINE}>
          {r.country || "—"}
        </span>
      ),
    },
    {
      key: "phone",
      header: "تلفن",
      align: "center" as const,
      className: COL_PHONE,
      render: (r: AdminExportRequest) =>
        r.phone ? (
          <span dir="ltr" className="inline-block whitespace-nowrap tabular-nums">
            {phoneDisplayValue(normalizeAmountDigits(r.phone), locale)}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "sale_type",
      header: "نوع فروش",
      align: "center" as const,
      className: COL_SALE,
      render: (r: AdminExportRequest) =>
        SALE_TYPE_LABEL[r.sale_type ?? ""] ?? "—",
    },
    {
      key: "status",
      header: "وضعیت",
      align: "center" as const,
      className: COL_STATUS,
      render: (r: AdminExportRequest) => {
        const status = statusKey(r.status);
        return (
          <span className="mx-auto inline-flex max-w-full justify-center">
            <StatusBadge
              status={status}
              label={FILTER_LABEL[status]}
              className="whitespace-nowrap max-lg:max-w-full max-lg:truncate max-lg:px-1.5 max-lg:py-0.5 max-lg:text-[10px]"
            />
          </span>
        );
      },
    },
    {
      key: "created",
      header: "تاریخ",
      align: "center" as const,
      className: COL_DATE,
      render: (r: AdminExportRequest) =>
        r.created_at ? (
          <span className="text-xs text-gray-500 dark:text-gray-400">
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
      className: COL_ACTIONS,
      render: (r: AdminExportRequest) => (
        <div
          className={ACTIONS_ROW_CLASS}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => startEdit(r)}
            className={`${ADMIN_ACTION_NEUTRAL} ${ACTION_BTN_CLASS}`}
          >
            ویرایش
          </button>
          {r.phone ? (
            <a
              href={`tel:${normalizeAmountDigits(r.phone)}`}
              className={`${ADMIN_ACTION_NEUTRAL} ${ACTION_BTN_CLASS}`}
            >
              تماس
            </a>
          ) : null}
        </div>
      ),
    },
  ];

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  return (
    <div
      className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          درخواست‌های صادرات
        </h2>
      </div>

      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="جستجوی شرکت ، کالا ، مقصد ، تلفن"
          trailing={
            <AdminPanelSearchStatusFilters
              filters={STATUS_FILTERS}
              value={statusFilter}
              onChange={setStatusFilter}
              getLabel={(f) => FILTER_LABEL[f]}
              ariaLabel="فیلتر وضعیت"
              variant="dropdown"
            />
          }
        />
      </div>

      <AdminListWithScrollbarRail
        snapOnMobile
        contentKey={`export-requests-${statusFilter}-${searchQuery}-${filtered.length}`}
      >
        <DataTable
          columns={columns}
          data={filtered}
          onRowClick={startEdit}
          emptyMessage={emptyMessage}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          keepHeaderWhenEmpty
          fillHeightWhenEmpty
          tableClassName="min-w-0 w-full table-fixed"
        />
      </AdminListWithScrollbarRail>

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
                <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">
                  وضعیت
                </span>
                <SelectMenu
                  value={editStatus}
                  onChange={setEditStatus}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  options={STATUS_FILTERS.filter((s) => s !== "all").map((s) => ({
                    value: s,
                    label: FILTER_LABEL[s],
                  }))}
                />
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
              {editError ? (
                <p className="text-sm font-dana text-red-500">{editError}</p>
              ) : null}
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
    </div>
  );
}
