"use client";

import { useState } from "react";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { toast } from "react-toastify";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminSupplierOrigins,
  useUpdateSupplierCity,
  type AdminSupplierOrigin,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale } from "@/lib/i18n/format";

/** وضعیت ویرایش‌نشدهٔ یک ردیف در نقشهٔ تغییرات محلی */
type RowEdit = { cityId: number | null; dirty: boolean };

/**
 * فهرست تامین‌کنندگان با شهر انبار — هم‌ساختار فهرست روش‌های ارسال:
 * سربرگ ستون‌ها، ریل اسکرول کنار لیست و پرکردن تمام ارتفاع فرم؛ اگر ردیف‌ها
 * از ارتفاع بیشتر شوند فقط بدنهٔ لیست اسکرول می‌خورد.
 *
 * `embedded` = داخل تب صفحهٔ روش‌ها/مسیرهای ارسال رندر می‌شود؛ در این حالت
 * سربرگ تکراری (عنوان/توضیح) نمایش داده نمی‌شود چون تب خودش عنوان را دارد.
 * جستجوی نام تامین‌کننده روی سرور انجام می‌شود (`search`).
 */
export function AdminSupplierOriginCitiesSection({
  embedded = false,
  search = "",
}: {
  embedded?: boolean;
  search?: string;
} = {}) {
  const { t, locale } = useLocale();
  const [page, setPage] = useState(1);
  // تغییرات محلی هر ردیف — با عوض شدن داده از سرور (بعد از ذخیره/رفرش) پاک می‌شود
  const [edits, setEdits] = useState<Record<number, RowEdit>>({});
  // عبارت جستجوی قبلی — با تغییرش صفحه و ویرایش‌های محلی صفر می‌شوند
  const [lastSearch, setLastSearch] = useState(search);
  const { data, isLoading, isError, refetch } = useAdminSupplierOrigins(page, search);
  const updateCity = useUpdateSupplierCity();

  const suppliers = data?.data ?? [];
  const lastPage = data?.meta.last_page ?? 1;

  // الگوی «تنظیم state هنگام تغییر پراپ» در رندر (بدون effect و رندر آبشاری)
  if (lastSearch !== search) {
    setLastSearch(search);
    setPage(1);
    setEdits({});
  }

  const cityOf = (supplier: AdminSupplierOrigin) =>
    edits[supplier.id]?.cityId ?? supplier.city_id;
  const isDirty = (supplier: AdminSupplierOrigin) => Boolean(edits[supplier.id]?.dirty);

  async function save(supplier: AdminSupplierOrigin) {
    const cityId = cityOf(supplier);
    if (!cityId) return;
    try {
      await updateCity.mutateAsync({ supplierId: supplier.id, cityId });
      setEdits((prev) => ({ ...prev, [supplier.id]: { cityId, dirty: false } }));
      toast.success(t("admin.shipping.originsSaved"));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  const columns = [
    {
      key: "supplier",
      header: t("admin.shipping.originsSupplier"),
      align: "start" as const,
      // نام فروشگاه بلند جدول را پهن نکند؛ در ستون عملیات همیشه دکمه‌ها دیده شوند
      className: "max-w-[11rem] truncate",
      render: (supplier: AdminSupplierOrigin) => (
        <span className="block truncate font-dana-medium text-zinc-700 dark:text-white">
          {supplier.shop_name ?? "—"}
        </span>
      ),
    },
    {
      key: "partner",
      header: t("admin.shipping.originsPartner"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (supplier: AdminSupplierOrigin) => (
        <span className="text-zinc-600 dark:text-zinc-300">{supplier.full_name ?? "—"}</span>
      ),
    },
    {
      key: "mobile",
      header: t("admin.shipping.originsMobile"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (supplier: AdminSupplierOrigin) => (
        <span dir="ltr" className="tabular-nums">
          {supplier.mobile ? ensureDigitsForLocale(supplier.mobile, locale) : "—"}
        </span>
      ),
    },
    {
      key: "province",
      header: t("admin.shipping.originsProvince"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (supplier: AdminSupplierOrigin) => supplier.province ?? "—",
    },
    {
      key: "city",
      header: t("admin.shipping.originsCity"),
      align: "center" as const,
      render: (supplier: AdminSupplierOrigin) => (
        <div className="mx-auto w-[10.5rem] max-w-full max-lg:w-[8rem]">
          <AdminCityPicker
            label=""
            value={cityOf(supplier)}
            onChange={(id) =>
              setEdits((prev) => ({
                ...prev,
                [supplier.id]: { cityId: id, dirty: true },
              }))
            }
          />
        </div>
      ),
    },
    {
      key: "status",
      header: t("admin.shipping.columnStatus"),
      align: "center" as const,
      // پدینگ افقی کمتر تا فضای لازم به ستون عملیات برسد
      className: "whitespace-nowrap px-2!",
      render: (supplier: AdminSupplierOrigin) =>
        supplier.status ? (
          <StatusBadge
            status={supplier.status_key ?? "pending"}
            label={supplier.status.label}
          />
        ) : (
          "—"
        ),
    },
    {
      key: "actions",
      header: t("admin.shipping.columnActions"),
      align: "center" as const,
      // عرض صریح تا DataTable ستون عملیات را ۲۸٪ عرض جدول نبندد
      className: "w-[10.5rem] whitespace-nowrap lg:min-w-[10.5rem]",
      render: (supplier: AdminSupplierOrigin) => (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void save(supplier)}
            disabled={
              !isDirty(supplier) ||
              !cityOf(supplier) ||
              (updateCity.isPending && updateCity.variables?.supplierId === supplier.id)
            }
            className={`${ADMIN_SECONDARY_ACTION_CLASS} whitespace-nowrap disabled:opacity-50`}
          >
            {t("common.save")}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {!embedded && (
        <div className="shrink-0">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.shipping.originsTitle")}
          </h2>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            {t("admin.shipping.originsDescription")}
          </p>
        </div>
      )}

      {/* لودینگ وسط ناحیهٔ فرم (نه نقطه‌های کوچک بالای فهرست) — با تعویض تب،
          اسپینر در مرکز همان ناحیهٔ محتوا دیده می‌شود */}
      {isLoading && <AdminLoadingState className="flex-1" />}

      {isError && (
        <div className="space-y-3">
          <p className="font-dana text-red-500">{t("admin.shipping.originsLoadError")}</p>
          <button type="button" onClick={() => refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
            {t("admin.shipping.retry")}
          </button>
        </div>
      )}

      {!isLoading && !isError && (
        <AdminListWithScrollbarRail
          contentKey={`${search}-${page}-${suppliers.length}`}
          scrollableX
          snapOnMobile
        >
          <DataTable
            columns={columns}
            data={suppliers}
            dir="rtl"
            scrollable={false}
            stickyHeader
            keepHeaderWhenEmpty
            emptyMessage={search.trim() ? t("common.noData") : t("admin.shipping.originsEmpty")}
            fillHeightWhenEmpty
            wrapperClassName="rounded-none border-0"
            tableClassName="min-w-full"
          />
        </AdminListWithScrollbarRail>
      )}

      {!isLoading && lastPage > 1 && (
        <div className="flex shrink-0 items-center gap-3 text-sm font-dana">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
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
    </div>
  );
}
