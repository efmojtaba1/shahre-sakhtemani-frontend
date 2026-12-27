"use client";

import { useMemo, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import type { AdminSupplierShipmentStatus } from "@/types/admin-order";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { adminExtrasApi } from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";
import { ADMIN_ACTION_NEUTRAL } from "@/lib/admin-action-button-styles";

/** بخش‌های مشترک صفحه جزئیات سفارش ادمین (جدول مرسوله‌ها و هدر ستون مبلغ). */

export function moneyColumnHeader(
  title: string,
  unitLabel: string,
  showUnit: boolean
): ReactNode {
  // «فی» بدون واحد است؛ «جمع» واحدش داخل پرانتز نمایش داده میشود.
  const withUnit = showUnit ? (
    <>
      {title} <span className="text-[0.8em]">(</span> {unitLabel}{" "}
      <span className="text-[0.8em]">)</span>
    </>
  ) : (
    title
  );
  return (
    <>
      <span className="hidden whitespace-nowrap lg:inline">{withUnit}</span>
      <span className="flex flex-col items-center gap-0.5 leading-tight lg:hidden">
        <span>{title}</span>
        {showUnit && (
          <span className="text-[10px] font-dana font-normal text-gray-500 dark:text-gray-400">
            <span className="text-[0.8em]">(</span> {unitLabel}{" "}
            <span className="text-[0.8em]">)</span>
          </span>
        )}
      </span>
    </>
  );
}

const SHIPMENT_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "pending", label: "در انتظار آماده سازی" },
  { value: "preparing", label: "در حال آماده‌سازی" },
  { value: "packed", label: "بسته‌بندی شد" },
  { value: "shipped", label: "خارج شده از انبار" },
  { value: "in_transit", label: "در مسیر مقصد" },
  { value: "out_for_delivery", label: "در حال تحویل" },
  { value: "delivered", label: "تحویل داده شد" },
  { value: "failed_delivery", label: "عدم تحویل" },
  { value: "returned", label: "مرجوع شده" },
  { value: "lost", label: "مفقود" },
  { value: "canceled", label: "لغو شده" },
];

/**
 * انتقال‌های مجاز وضعیت مرسوله — آینهٔ ShipmentStatus::allowedTransitions در
 * بک‌اند. مدل Shipment هر انتقال خارج از این فهرست را با DomainException رد
 * می‌کند؛ اگر همهٔ وضعیت‌ها پیشنهاد شوند، انتخاب یک وضعیت نامجاز خطا می‌دهد.
 */
const SHIPMENT_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ["preparing", "packed", "canceled"],
  preparing: ["packed", "shipped", "canceled"],
  packed: ["shipped", "canceled"],
  shipped: ["in_transit", "delivered"],
  in_transit: ["out_for_delivery", "failed_delivery", "lost", "returned", "delivered"],
  out_for_delivery: ["delivered", "failed_delivery"],
  failed_delivery: ["out_for_delivery", "returned"],
  returned: ["pending"],
  delivered: ["returned"],
  lost: [],
  canceled: [],
};

/** وضعیت‌هایی که مرسوله‌شان قابل ارسال دوباره است (کالا گم شده یا برگشته) */
const RESHIPPABLE_STATUSES = new Set(["lost", "returned"]);

/** فیلد وضعیت — همان استایل فیلد شهر/استان در فرم کاربر، فقط بدون پس‌زمینه */
const STATUS_FIELD_CLASS =
  "h-9 min-h-9 w-full min-w-0 cursor-pointer focus:cursor-text rounded-xl border border-gray-200 dark:border-white/20 bg-transparent px-4 py-2 text-xs font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 outline-none transition-all";

/** تغییر وضعیت یک مرسوله از جدول وضعیت ارسال — انتخاب از لیست جستجوپذیر،
 * بدون دکمهٔ ثبت (همان رفتار انتخاب شهر در فرم ویرایش کاربر) */
function ShipmentReshipAction({ shipmentId }: { shipmentId: number }) {
  const qc = useQueryClient();
  const reship = useMutation({
    mutationFn: () => adminExtrasApi.shipments.reship(shipmentId),
    onSuccess: () => {
      toast.success("مرسولهٔ جایگزین ساخته شد");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  return (
    <button
      type="button"
      disabled={reship.isPending}
      onClick={() => reship.mutate()}
      className={`${ADMIN_ACTION_NEUTRAL} h-9 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px]`}
    >
      {reship.isPending ? "..." : "ارسال دوباره"}
    </button>
  );
}

/** عملیات درگاه شرکت حمل برای یک مرسوله: ثبت، رهگیری، برچسب و لغو. */
function ShipmentCarrierActions({ shipmentId }: { shipmentId: number }) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["admin"] });
  const book = useMutation({
    mutationFn: () => adminExtrasApi.shipments.book(shipmentId),
    onSuccess: () => {
      toast.success("مرسوله در شرکت حمل ثبت شد");
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });
  const refresh = useMutation({
    mutationFn: () => adminExtrasApi.shipments.refreshTracking(shipmentId),
    onSuccess: () => {
      toast.success("رهگیری به‌روز شد");
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });
  const cancel = useMutation({
    mutationFn: () => adminExtrasApi.shipments.cancelCarrier(shipmentId),
    onSuccess: (res) => {
      toast.success((res as { message?: string })?.message ?? "بوکینگ کریر لغو شد");
      invalidate();
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  return (
    <div className="flex flex-wrap items-center gap-1">
      <button
        type="button"
        disabled={book.isPending}
        onClick={() => book.mutate()}
        className={`${ADMIN_ACTION_NEUTRAL} h-9 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px]`}
      >
        {book.isPending ? "..." : "ثبت در شرکت حمل"}
      </button>
      <button
        type="button"
        disabled={refresh.isPending}
        onClick={() => refresh.mutate()}
        className={`${ADMIN_ACTION_NEUTRAL} h-9 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px]`}
      >
        {refresh.isPending ? "..." : "رهگیری"}
      </button>
      <a
        href={adminExtrasApi.shipments.labelUrl(shipmentId)}
        target="_blank"
        rel="noreferrer"
        className={`${ADMIN_ACTION_NEUTRAL} flex h-9 items-center max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px]`}
      >
        برچسب
      </a>
      <button
        type="button"
        disabled={cancel.isPending}
        onClick={() => cancel.mutate()}
        className={`${ADMIN_ACTION_NEUTRAL} h-9 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px]`}
      >
        {cancel.isPending ? "..." : "لغو کریر"}
      </button>
    </div>
  );
}

function ShipmentStatusAction({ shipmentId, current }: { shipmentId: number; current: string }) {
  const qc = useQueryClient();
  const update = useMutation({
    mutationFn: (status: string) =>
      adminExtrasApi.shipments.update(shipmentId, { status }),
    onSuccess: () => {
      toast.success("وضعیت مرسوله به‌روزرسانی شد");
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (error) => toast.error(toApiError(error).message),
  });

  const currentLabel =
    SHIPMENT_STATUS_OPTIONS.find((o) => o.value === current)?.label ?? current;
  // همهٔ وضعیت‌ها در لیست دیده می‌شوند، ولی فقط وضعیت فعلی و انتقال‌های مجاز
  // از آن قابل انتخاب‌اند (بقیه غیرفعال نمایش داده می‌شوند تا لیست ناقص نباشد)
  const allowed = new Set([current, ...(SHIPMENT_STATUS_TRANSITIONS[current] ?? [])]);
  const options = SHIPMENT_STATUS_OPTIONS.map((o) => ({
    ...o,
    disabled: !allowed.has(o.value),
  }));
  const locked = options.filter((o) => !o.disabled).length <= 1;

  return (
    <div className="w-full max-w-full min-w-0 lg:w-[9rem]">
      <SearchableSelect
        hideLabel
        label="وضعیت مرسوله"
        placeholder="وضعیت مرسوله"
        searchPlaceholder="جستجوی وضعیت"
        options={options.map((o) => ({
          id: o.value,
          name: o.label,
          disabled: o.disabled,
        }))}
        value={currentLabel}
        selectedId={current}
        onChange={(_name, id) => {
          if (typeof id === "string" && id !== current) update.mutate(id);
        }}
        allowCustom={false}
        disabled={update.isPending || locked}
        fieldClassName={STATUS_FIELD_CLASS}
      />
    </div>
  );
}

export function SupplierShipmentsStatusTable({
  rows,
  onSupplierClick,
  onItemsClick,
}: {
  rows: AdminSupplierShipmentStatus[];
  onSupplierClick: (supplierId: number) => void;
  onItemsClick: (supplierId: number) => void;
}) {
  const { t, locale } = useLocale();
  const { convert, formatMoneyNoUnit, unitLabel } = useCurrency();

  const columns = useMemo(
    () => [
      {
        key: "supplier_name",
        header: t("admin.supplierShipmentColSupplier"),
        align: "start" as const,
        className:
          "max-lg:w-[17%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (row: AdminSupplierShipmentStatus) => (
          <button
            type="button"
            onClick={() => onSupplierClick(row.supplier_id)}
            className="block w-full min-w-0 cursor-pointer truncate text-start text-orange-300 hover:underline max-lg:text-xs"
          >
            {row.supplier_name}
          </button>
        ),
      },
      {
        key: "status",
        header: t("admin.supplierShipmentColStatus"),
        align: "center" as const,
        className:
          "max-lg:w-[13%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:text-xs",
        render: (row: AdminSupplierShipmentStatus) => {
          const label = t(`status.${row.status}`);
          return (
            <>
              <span className="block min-w-0 truncate text-xs font-dana-medium text-indigo-800 dark:text-indigo-300 lg:hidden">
                {label}
              </span>
              <span className="hidden lg:inline-flex">
                <StatusBadge status={row.status} label={label} />
              </span>
            </>
          );
        },
      },
      {
        key: "tracking_code",
        header: t("admin.trackingCode"),
        align: "center" as const,
        // کد رهگیری پستی بلند است — این ستون باید کل کد را نشان دهد
        className:
          "max-lg:w-[25%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:text-xs lg:min-w-[10rem]",
        render: (row: AdminSupplierShipmentStatus) =>
          row.tracking_code ? (
            <span
              dir="ltr"
              className="block min-w-0 tabular-nums max-lg:break-all max-lg:text-[10px] lg:whitespace-nowrap"
            >
              {ensureDigitsForLocale(row.tracking_code ?? "", locale)}
            </span>
          ) : (
            <span className="text-gray-400">—</span>
          ),
      },
      {
        key: "paid",
        header: moneyColumnHeader("پرداختی", unitLabel, false),
        align: "center" as const,
        className:
          "max-lg:w-[14%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs max-lg:whitespace-nowrap",
        render: (row: AdminSupplierShipmentStatus) => {
          // جمع پرداختی اقلام همین تامین‌کننده (فی × تعداد)
          const paid = (row.items ?? []).reduce(
            (sum, item) => sum + item.unit_price * item.quantity,
            0
          );
          return (
            <span className="inline-block whitespace-nowrap tabular-nums max-lg:text-xs">
              {formatMoneyNoUnit(convert(paid))}
            </span>
          );
        },
      },
      {
        key: "actions",
        header: t("common.actions"),
        align: "center" as const,
        // دسکتاپ: عرض ستون به اندازه محتوای خودش (۱٪ + nowrap) تا فاصلهٔ
        // ۲۰px از لبه با پدینگ سلول رعایت شود، بی‌آنکه دکمه‌ها کشیده شوند
        className:
          "max-lg:w-[31%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs lg:w-[1%] lg:whitespace-nowrap",
        render: (row: AdminSupplierShipmentStatus) => (
          // کلیک روی دکمه‌ها یا فیلد وضعیت نباید ردیف را هم باز کند
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex flex-col items-stretch gap-1.5 lg:flex-row lg:flex-nowrap lg:items-center lg:justify-center"
          >
            <button
              type="button"
              onClick={() => onItemsClick(row.supplier_id)}
              className={`${ADMIN_ACTION_NEUTRAL} h-9 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px]`}
            >
              {t("admin.supplierShipmentItems")}
            </button>
            {row.shipment_id ? (
              <ShipmentStatusAction
                key={`${row.shipment_id}-${row.status}`}
                shipmentId={row.shipment_id}
                current={row.status}
              />
            ) : null}
            {row.shipment_id && RESHIPPABLE_STATUSES.has(row.status) ? (
              <ShipmentReshipAction shipmentId={row.shipment_id} />
            ) : null}
            {row.shipment_id ? <ShipmentCarrierActions shipmentId={row.shipment_id} /> : null}
          </div>
        ),
      },
    ],
    [t, locale, onSupplierClick, onItemsClick, convert, formatMoneyNoUnit, unitLabel]
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AdminListWithScrollbarRail contentKey={`supplier-shipments-${rows.length}`}>
        <DataTable
          columns={columns}
          data={rows.map((row, index) => ({ ...row, id: index }))}
          emptyMessage={t("common.noData")}
          align="start"
          scrollable={false}
          stickyHeader
          compact
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-0"
          wrapperClassName="rounded-none border-0"
          onRowClick={(row) => onSupplierClick(row.supplier_id)}
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
