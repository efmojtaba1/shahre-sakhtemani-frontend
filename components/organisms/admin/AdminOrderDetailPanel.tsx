"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminDocumentPreviewModal } from "@/components/molecules/admin/AdminDocumentPreviewModal";
import { AdminOrderStatusActions } from "@/components/molecules/admin/AdminOrderStatusActions";
import {
  AdminAdjustmentNoteCreateModal,
  AdminAdjustmentNotesPanel,
} from "@/components/organisms/admin/AdminAdjustmentNotesPanel";
import {
  AdminRefundCreateModal,
  AdminRefundsPanel,
} from "@/components/organisms/admin/AdminRefundsPanel";
import { AdminSupplierDocumentActions } from "@/components/molecules/admin/AdminSupplierDocumentActions";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import type {
  AdminOrderItem,
  AdminSupplierShipmentStatus,
} from "@/types/admin-order";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  ensureDigitsForLocale,
  formatAmountDigits,
  formatIntegerDigits,
} from "@/lib/i18n/format";
import { useAdminOrder } from "@/hooks/queries/use-admin-panel";
import { adminExtrasApi } from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";
import { useAdminSupplier } from "@/hooks/queries/use-admin-suppliers";
import { useShopSettingsGrouped } from "@/hooks/queries/use-shop-settings";
import { flattenSettings } from "@/lib/store-location";
import { adminOrderStatusSuccessMessage } from "@/lib/admin-order-status";
import { numberToPersianWords } from "@/lib/persian-words";
import {
  ADMIN_ACTION_NEUTRAL,
  adminActionGrowClass,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import { ADMIN_PANEL_INNER_FILL_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import type { OrderStatus } from "@/types/models";

const PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";
const DIVIDER_CLASS = "border-gray-100 dark:border-white/10";
const TAB_CONTENT_CLASS =
  "flex min-h-0 flex-1 flex-col gap-2.5 px-4 pb-4 pt-3 sm:px-5";
const TAB_PANEL_CLASS = "flex min-h-0 flex-1 flex-col gap-2.5";
const READONLY_FIELD_CLASS =
  "cursor-default !bg-transparent focus:ring-0 dark:!bg-transparent";
const READONLY_TEXTAREA_CLASS = `${READONLY_FIELD_CLASS} w-full min-h-0 flex-1 resize-none rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none dark:border-white/20 dark:text-white`;
const SUPPLIER_TEXTAREA_CLASS = `${READONLY_TEXTAREA_CLASS} max-h-[4.75rem]`;

const TAB_ACTIVE_CLASS = "bg-orange-300 text-zinc-800 dark:text-zinc-900";
const TAB_IDLE_CLASS =
  "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400";

const DETAIL_TABS = [
  { id: "customer", labelKey: "admin.orderTabCustomer" },
  { id: "supplier", labelKey: "admin.orderTabSupplier" },
  { id: "details", labelKey: "admin.orderTabDetails" },
  { id: "adjustments", labelKey: "admin.orderTabAdjustments" },
] as const;

export type AdminOrderDetailTabId =
  | "customer"
  | "details"
  | "supplier"
  | "adjustments";

export function parseAdminOrderDetailTab(
  tab: string | null | undefined
): AdminOrderDetailTabId | undefined {
  if (
    tab === "customer" ||
    tab === "details" ||
    tab === "supplier" ||
    tab === "adjustments"
  ) {
    return tab;
  }
  return undefined;
}

function getTabs(variant: "order" | "shipment") {
  // اصلاحیه‌ها مختص سفارش است — در فرم مرسوله نمایش داده نمی‌شود
  return variant === "order"
    ? DETAIL_TABS
    : DETAIL_TABS.filter((tab) => tab.id !== "adjustments");
}

function isValidTab(
  tab: AdminOrderDetailTabId | undefined,
  variant: "order" | "shipment"
): tab is AdminOrderDetailTabId {
  if (!tab) return false;
  return getTabs(variant).some((t) => t.id === tab);
}

function displayValue(value?: string | number | null) {
  if (value === undefined || value === null) return "—";
  const text = String(value).trim();
  return text ? text : "—";
}

/**
 * شمارهٔ موبایل در فرم مشاهده سفارش: ابتدا ۴ رقم، فاصله، ۳ رقم، فاصله، ۴ رقم
 * آخر — با ارقام فارسی وقتی زبان سایت fa است.
 */
function displayMobile(mobile: string | null | undefined, locale: string): string {
  const digits = String(mobile ?? "").replace(/\D/g, "");
  if (!digits) return "—";
  const grouped = digits.length === 11
    ? `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
    : digits;
  return ensureDigitsForLocale(grouped, locale as Parameters<typeof ensureDigitsForLocale>[1]);
}

/** بازهٔ تحویل ذخیره‌شده (09-12 | 12-17 | any) را به برچسب چندزبانه تبدیل می‌کند. */
function deliverySlotLabel(
  slot: string | null | undefined,
  t: (key: string) => string
): string {
  const key =
    slot === "09-12"
      ? "admin.slot09_12"
      : slot === "12-17"
        ? "admin.slot12_17"
        : slot === "any"
          ? "admin.slotAny"
          : null;

  if (!key) return "—";
  const label = t(key);
  return label === key ? "—" : label;
}

function moneyColumnHeader(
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

type SupplierDocument = { label: string; url: string };

function splitSupplierDocuments(documents: SupplierDocument[]) {
  const national =
    documents.find((d) => /کارت ملی|national\s*id/i.test(d.label)) ??
    documents[0];
  const business =
    documents.find((d) => /مجوز|کسب|business|license/i.test(d.label)) ??
    documents.find((d) => d !== national) ??
    documents[1];

  return { national, business };
}

interface AdminOrderDetailPanelProps {
  orderNumber: string;
  onBack: () => void;
  /** کلید ترجمه دکمه بازگشت — پیش‌فرض لیست سفارشات */
  backLabelKey?: string;
  /** کلید ترجمه عنوان صفحه */
  profileTitleKey?: string;
  /** کلید ترجمه عنوان خلاصه‌شدهٔ صفحه — فقط موبایل (ردیف اول هدر) */
  profileTitleShortKey?: string;
  /** سفارش عادی یا جزئیات مرسوله — هر دو ۳ تب */
  variant?: "order" | "shipment";
  /** تب اولیه هنگام باز شدن جزئیات */
  initialTab?: AdminOrderDetailTabId;
  /** شناسه تأمین‌کننده مرسوله — برای تب مشخصات تأمین‌کننده */
  supplierId?: number | null;
}

export function AdminOrderDetailPanel({
  orderNumber,
  onBack,
  backLabelKey = "common.back",
  profileTitleKey = "admin.orderProfileTitle",
  profileTitleShortKey = "admin.orderProfileTitleShort",
  variant = "order",
  initialTab,
  supplierId,
}: AdminOrderDetailPanelProps) {
  const { t, formatDate, locale } = useLocale();
  const { formatMoney, formatMoneyNoUnit, unitLabel, convert } = useCurrency();
  const pathname = usePathname();
  const router = useRouter();
  const { data: order, isLoading } = useAdminOrder(orderNumber);
  const tabs = getTabs(variant);
  const [activeTab, setActiveTab] = useState<AdminOrderDetailTabId>("customer");
  /**
   * نمایش درجای یک تامین‌کننده جای جدول: مشخصاتش یا اقلام سفارشش.
   * بازگشت با همان دکمهٔ بازگشت هدر انجام می‌شود (یک مرحله به لیست).
   */
  const [supplierView, setSupplierView] = useState<{
    supplierId: number;
    kind: "info" | "items";
  } | null>(null);
  /** مودال ثبت اصلاحیهٔ جدید — از دکمهٔ هدر در تب اصلاحیه‌ها */
  const [adjustmentModalOpen, setAdjustmentModalOpen] = useState(false);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  /**
   * زیرتب فعال در تب «اصلاح و مرجوعی سفارش»:
   * adjustment = لیست اصلاحیه‌ها، refund = لیست مرجوعی‌ها.
   * دکمهٔ بالای فرم و لیست نمایش‌داده‌شده هر دو با همین مقدار عوض می‌شوند.
   */
  const [adjustmentView, setAdjustmentView] = useState<"adjustment" | "refund">(
    "adjustment"
  );
  const [resolvedSupplierId, setResolvedSupplierId] = useState<number | null>(
    supplierId ?? null
  );
  const shouldSyncTabUrl =
    pathname.startsWith("/admin/orders/") ||
    pathname.startsWith("/admin/shipments/");

  /** دکمهٔ بازگشت هدر: اول بستن فرم تامین‌کننده، بعد رفتار قبلی خودش */
  function handleBack() {
    if (supplierView) {
      setSupplierView(null);
      return;
    }
    onBack();
  }

  const changeTab = useCallback(
    (tab: AdminOrderDetailTabId) => {
      // با تغییر تب، نمای درجای تامین‌کننده بسته می‌شود تا دکمهٔ بازگشت هدر
      // دوباره رفتار عادی خودش را داشته باشد
      setSupplierView(null);
      setActiveTab(tab);
      if (!shouldSyncTabUrl) return;
      const url =
        tab !== "customer"
          ? `${pathname}?tab=${encodeURIComponent(tab)}`
          : pathname;
      router.replace(url, { scroll: false });
    },
    // setSupplierView (setter پایدار) هم داخل callback صدا زده می‌شود؛
    // لحاظ‌کردنش در وابستگی‌ها، شرط react-hooks/preserve-manual-memoization را راضی می‌کند
    [pathname, router, shouldSyncTabUrl, setSupplierView]
  );

  // تب اولیه/نرمال‌سازی حین رندر (جایگزین useEffect) — ناوبری URL در effect جدا می‌ماند
  const initialResolvedTab = isValidTab(initialTab, variant)
    ? initialTab
    : "customer";
  const [prevTabInitKey, setPrevTabInitKey] = useState<string | null>(null);
  const tabInitKey = `${orderNumber}|${initialResolvedTab}|${variant}|${pathname}|${shouldSyncTabUrl ? "1" : "0"}`;
  if (tabInitKey !== prevTabInitKey) {
    setPrevTabInitKey(tabInitKey);
    setActiveTab(initialResolvedTab);
  }

  useEffect(() => {
    if (!shouldSyncTabUrl || initialResolvedTab === "customer") return;
    router.replace(`${pathname}?tab=${encodeURIComponent(initialResolvedTab)}`, {
      scroll: false,
    });
  }, [orderNumber, initialResolvedTab, pathname, router, shouldSyncTabUrl]);

  // همگام‌سازی resolvedSupplierId از prop — حین رندر (جایگزین useEffect)
  const [prevSupplierProp, setPrevSupplierProp] = useState<{
    supplierId: number | null | undefined;
    orderNumber: string;
  } | null>(null);
  if (
    supplierId !== prevSupplierProp?.supplierId ||
    orderNumber !== prevSupplierProp?.orderNumber
  ) {
    setPrevSupplierProp({ supplierId, orderNumber });
    setResolvedSupplierId(supplierId ?? null);
  }

  // تب تأمین‌کننده بدون تأمین‌کنندهٔ مشخص ← اولین تأمین‌کننده — حین رندر
  const firstSupplierId = order?.supplier_shipments?.[0]?.supplier_id;
  const [prevAutoSupplierKey, setPrevAutoSupplierKey] = useState<
    string | null
  >(null);
  const autoSupplierKey = `${activeTab === "supplier" ? "1" : "0"}|${resolvedSupplierId ?? "none"}|${firstSupplierId ?? "none"}`;
  if (autoSupplierKey !== prevAutoSupplierKey) {
    setPrevAutoSupplierKey(autoSupplierKey);
    if (
      activeTab === "supplier" &&
      resolvedSupplierId == null &&
      firstSupplierId != null
    ) {
      setResolvedSupplierId(firstSupplierId);
    }
  }

  const orderItemRows = useMemo(
    () =>
      (order?.items ?? []).map((item: AdminOrderItem, index: number) => ({
        ...item,
        id: index,
      })),
    [order?.items]
  );

  // اقلام همان تامین‌کننده در نمای «اقلام سفارش» — از مرسوله‌های او
  const supplierItemRows = useMemo(() => {
    if (supplierView?.kind !== "items") return [];
    const shipments = order?.supplier_shipments ?? [];
    const supplierName =
      shipments.find((s) => s.supplier_id === supplierView.supplierId)
        ?.supplier_name ?? "";
    return shipments
      .filter((s) => s.supplier_id === supplierView.supplierId)
      .flatMap((s) => s.items ?? [])
      .map((item, index) => ({
        id: index,
        name: item.name,
        supplier_name: supplierName,
        quantity: item.quantity,
        unit_price: item.unit_price,
        shipping_amount: item.shipping_amount ?? 0,
      }));
  }, [order?.supplier_shipments, supplierView]);

  const supplierItemsTotal = useMemo(
    () =>
      supplierItemRows.reduce(
        (sum, item) => sum + item.unit_price * item.quantity,
        0
      ),
    [supplierItemRows]
  );

  // هزینه ارسال همین تامین‌کننده (نه ارسال کلی سفارش):
  // اول سهم اعلام‌شدهٔ بک‌اند برای مرسوله‌های او، وگرنه جمع سهم ارسال اقلامش
  const supplierShippingTotal = useMemo(() => {
    if (supplierView?.kind !== "items") return 0;
    const shipments = (order?.supplier_shipments ?? []).filter(
      (s) => s.supplier_id === supplierView.supplierId
    );
    const declared = shipments.reduce(
      (sum, s) => sum + (s.shipping_amount ?? 0),
      0
    );
    if (declared > 0) return declared;
    return supplierItemRows.reduce(
      (sum, item) => sum + (item.shipping_amount ?? 0),
      0
    );
  }, [order?.supplier_shipments, supplierItemRows, supplierView]);

  // مبلغ نهایی به حروف فارسی — فقط در زبان فارسی
  const finalTotalWords = useMemo(() => {
    if (locale !== "fa") return null;
    const words = numberToPersianWords(Number(order?.total ?? 0));
    return words ? `${words} ${unitLabel}` : null;
  }, [locale, order?.total, unitLabel]);

  // جمع کل اقلام سفارش (unit_price × quantity)
  const orderItemsTotal = useMemo(
    () =>
      (order?.items ?? []).reduce(
        (sum: number, item: AdminOrderItem) => sum + item.unit_price * item.quantity,
        0
      ),
    [order?.items]
  );

  const orderItemColumns = useMemo(
    () => [
      {
        key: "name",
        header: t("admin.orderItemName"),
        align: "start" as const,
        className:
          "max-lg:w-[34%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (row: AdminOrderItem & { id: number }) => {
          const label = displayValue(row.name);
          if (row.slug) {
            return (
              <Link
                href={`/products/${row.slug}`}
                className="block min-w-0 truncate text-orange-300 hover:underline"
              >
                {label}
              </Link>
            );
          }
          return <span className="block min-w-0 truncate">{label}</span>;
        },
      },
      {
        key: "supplier",
        header: t("admin.orderItemSupplier"),
        align: "start" as const,
        className:
          "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (row: AdminOrderItem & { id: number }) => (
          <span className="inline-block max-w-full truncate text-xs text-zinc-600 dark:text-gray-300 max-lg:hidden lg:inline">
            {displayValue(row.supplier_name)}
          </span>
        ),
      },
      {
        key: "unit_price",
        header: moneyColumnHeader(t("admin.orderItemUnitPrice"), unitLabel, false),
        align: "center" as const,
        className:
          "lg:w-[130px] lg:min-w-[130px] max-lg:w-[22%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs max-lg:whitespace-nowrap",
        render: (row: AdminOrderItem & { id: number }) => (
          <>
            <span
              dir="ltr"
              className="inline-block tabular-nums max-lg:text-xs lg:hidden"
            >
              {formatAmountDigits(convert(row.unit_price), locale)}
            </span>
            <span className="hidden whitespace-nowrap lg:inline">
                {formatMoneyNoUnit(row.unit_price)}
              </span>
          </>
        ),
      },
      {
        key: "quantity",
        header: t("admin.orderItemQty"),
        align: "center" as const,
        className:
          "max-lg:w-[14%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:text-xs",
        render: (row: AdminOrderItem & { id: number }) => (
          <span className="inline-block tabular-nums max-lg:text-xs">
            {formatIntegerDigits(row.quantity, locale)}
          </span>
        ),
      },
      {
        key: "line_total",
        header: moneyColumnHeader(
          t("admin.orderItemLineTotal"),
          unitLabel,
          true
        ),
        align: "center" as const,
        className:
          "lg:w-[130px] lg:min-w-[130px] max-lg:w-[30%] max-lg:min-w-0 max-lg:max-w-[30%] max-lg:px-1 max-lg:py-2 max-lg:text-xs max-lg:whitespace-nowrap max-lg:overflow-hidden",
        render: (row: AdminOrderItem & { id: number }) => {
          const total = row.unit_price * row.quantity;
          return (
            <>
              <span
                dir="ltr"
                className="inline-block max-w-full truncate tabular-nums max-lg:text-xs lg:hidden"
              >
                {formatAmountDigits(convert(total), locale)}
              </span>
              <span className="hidden whitespace-nowrap lg:inline">
                  {formatMoneyNoUnit(total)}
                </span>
            </>
          );
        },
      },
    ],
    [t, formatMoneyNoUnit, unitLabel, convert, locale]
  );

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (!order) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
            {t(profileTitleKey)}
          </h1>
          <button type="button" onClick={onBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>{t(backLabelKey)}</span>
          </button>
        </div>
        <p className="font-dana text-gray-500">{t("admin.orderNotFound")}</p>
      </div>
    );
  }

  const orderDate = order.created_at
    ? formatDate(order.created_at)
    : "—";
  const dateParts = t("admin.orderDateLabel").split("{date}");
  const orderStatus = order.status as OrderStatus;

  // جمع‌بندی سفارش — در تب «جزئیات سفارش» و در نمای «اقلام سفارش» هر
  // تامین‌کننده دقیقا یکسان نمایش داده می‌شود (جمع اقلام، ارسال، مالیات،
  // مبلغ نهایی به حروف و عدد)
  const renderOrderSummary = (itemsTotal: number) => (
    <div className="shrink-0 rounded-xl border border-gray-100 p-3 dark:border-white/10">
      <div className="flex flex-col gap-1 text-sm">
        <div className="flex justify-between text-gray-500 dark:text-gray-300">
          <span>{t("admin.orderItemsTotal")}</span>
          <span>{formatMoney(itemsTotal)}</span>
        </div>
        {(order.discount_amount ?? 0) > 0 && (
          <div className="flex justify-between text-red-500">
            <span>{t("admin.posDiscountTotal")}</span>
            <span>{formatMoney(order.discount_amount ?? 0)}</span>
          </div>
        )}
        {(order.shipping_amount ?? 0) > 0 && (
          <div className="flex justify-between text-gray-500 dark:text-gray-300">
            <span>{t("admin.orderSummaryShipping")}</span>
            <span>{formatMoney(order.shipping_amount ?? 0)}</span>
          </div>
        )}
        {(order.tax_amount ?? 0) > 0 && (
          <div className="flex justify-between text-gray-500 dark:text-gray-300">
            <span>{t("admin.posTax")}</span>
            <span>{formatMoney(order.tax_amount ?? 0)}</span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-1 font-dana-demibold text-zinc-800 dark:border-white/10 dark:text-white">
          {/* سمت راست: لیبل «مبلغ نهایی» + مبلغ به حروف به‌صورت نشان رنگی */}
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="shrink-0">{t("admin.posFinal")}</span>
            {finalTotalWords && (
              <span className="inline-flex items-center justify-center rounded-lg bg-orange-300/20 px-2.5 py-1 text-center font-dana leading-[1.6] text-orange-500 dark:bg-orange-300/15 dark:text-orange-200">
                {finalTotalWords}
              </span>
            )}
          </div>
          <span className="shrink-0 text-orange-400 dark:text-orange-300">
            {formatMoney(order.total)}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className={ADMIN_PANEL_INNER_FILL_CLASS}>
      {/* موبایل دو ردیف: (۱) عنوان خلاصه + شماره سفارش + بج وضعیت (۲) دکمه‌ها — دسکتاپ تک‌ردیف مثل قبل */}
      <div className="flex shrink-0 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between lg:gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
              <span className="lg:hidden">{t(profileTitleShortKey)}</span>
              <span className="hidden lg:inline">{t(profileTitleKey)}</span>
            </h1>
            <span
              dir="ltr"
              className="inline-block min-w-0 truncate font-dana-medium text-sm tabular-nums text-zinc-600 dark:text-gray-300"
            >
              {ensureDigitsForLocale(order.order_number, locale)}
            </span>
            {order.created_at && (
              <span className="hidden text-sm font-dana font-normal text-gray-500 dark:text-gray-400 lg:inline">
                {dateParts[0]}
                <span dir="ltr" className="inline-block tabular-nums">
                  {orderDate}
                </span>
                {dateParts[1]}
              </span>
            )}
          </div>
          <StatusBadge
            status={orderStatus}
            className="shrink-0 max-lg:ms-auto"
          />
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 max-lg:w-full">
          {activeTab === "adjustments" ? (
            // در تب اصلاح/مرجوعی، اکشن‌های وضعیت سفارش جایش را یک دکمهٔ منطبق با
            // زیرتب فعال می‌گیرد: «ثبت اصلاحیه» یا «ثبت مرجوعی».
            <div className={adminTableActionsRowClass(false)}>
              {adjustmentView === "adjustment" ? (
                <button
                  type="button"
                  onClick={() => setAdjustmentModalOpen(true)}
                  className={`${ADMIN_ACTION_NEUTRAL} ${adminActionGrowClass(false)}`}
                >
                  {t("admin.orderAdjustmentNew")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setRefundModalOpen(true)}
                  className={`${ADMIN_ACTION_NEUTRAL} ${adminActionGrowClass(false)}`}
                >
                  {t("admin.orderRefundNew")}
                </button>
              )}
            </div>
          ) : (
            <AdminOrderStatusActions
              orderId={order.id}
              status={orderStatus}
              onError={(msg) => toast.error(msg)}
              onSuccess={(nextStatus) =>
                toast.success(adminOrderStatusSuccessMessage(nextStatus, t))
              }
            />
          )}
          <button type="button" onClick={handleBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>{t(backLabelKey)}</span>
          </button>
        </div>
      </div>

      <div className={PANEL_CLASS}>
        <nav
          className={`flex shrink-0 gap-2 border-b px-4 pt-3 pb-3 sm:px-5 ${DIVIDER_CLASS}`}
          aria-label={t("admin.orderTabsLabel")}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => changeTab(tab.id)}
              aria-current={activeTab === tab.id ? "step" : undefined}
              className={`flex-1 cursor-pointer rounded-xl py-2 text-center font-dana-medium transition-all text-sm max-lg:px-1 max-lg:py-1.5 max-lg:text-xs max-lg:leading-tight ${
                activeTab === tab.id ? TAB_ACTIVE_CLASS : TAB_IDLE_CLASS
              }`}
            >
              {tab.id === "supplier" ? (
                <>
                  <span className="lg:hidden">{t("admin.orderTabSupplierShort")}</span>
                  <span className="hidden lg:inline">{t(tab.labelKey)}</span>
                </>
              ) : tab.id === "adjustments" ? (
                <>
                  <span className="lg:hidden">{t("admin.orderTabAdjustmentsShort")}</span>
                  <span className="hidden lg:inline">{t(tab.labelKey)}</span>
                </>
              ) : (
                t(tab.labelKey)
              )}
            </button>
          ))}
        </nav>

        <div className={TAB_CONTENT_CLASS}>
          {activeTab === "customer" && (
            <div className={TAB_PANEL_CLASS}>
              {/* مشخصات مشتری و گیرنده — دو ستون */}
              <div className="grid shrink-0 gap-2.5 sm:grid-cols-2">
                <Input
                  label={t("admin.orderTabCustomer")}
                  value={displayValue(order.customer)}
                  readOnly
                  className={READONLY_FIELD_CLASS}
                />
                <Input
                  label={t("admin.customerMobile")}
                  value={displayMobile(order.customer_mobile, locale)}
                  readOnly
                  dir="ltr"
                  contentCenter
                  className={READONLY_FIELD_CLASS}
                />
                <Input
                  label={t("admin.recipientName")}
                  value={displayValue(order.recipient_name)}
                  readOnly
                  className={READONLY_FIELD_CLASS}
                />
                <Input
                  label={t("admin.recipientMobile")}
                  value={displayMobile(order.recipient_mobile, locale)}
                  readOnly
                  dir="ltr"
                  contentCenter
                  className={READONLY_FIELD_CLASS}
                />
              </div>

              {/* مقصد و روش ارسال — یک ردیف چهارستونه با عرض مساوی (3fr).
                  قبلاً این چهار فیلد در همان گرید دوستونهٔ بالا بودند و در دو
                  ردیف جدا می‌افتادند؛ حالا یک ردیف واحد و هم‌عرض‌اند. */}
              <div className="grid shrink-0 grid-cols-2 gap-2.5 sm:grid-cols-[repeat(4,3fr)]">
                <Input
                  label={t("admin.shipmentDestinationProvince")}
                  value={displayValue(order.shipping_province)}
                  readOnly
                  className={READONLY_FIELD_CLASS}
                />
                <Input
                  label={t("admin.shipmentDestinationCity")}
                  value={displayValue(order.shipping_city)}
                  readOnly
                  className={READONLY_FIELD_CLASS}
                />
                <Input
                  label={t("admin.shippingMethodLabel")}
                  value={displayValue(order.shipping_method)}
                  readOnly
                  className={READONLY_FIELD_CLASS}
                />
                <Input
                  label={t("admin.deliverySlot")}
                  value={deliverySlotLabel(order.delivery_slot, t)}
                  readOnly
                  className={READONLY_FIELD_CLASS}
                />
              </div>
              <div className="flex min-h-0 flex-1 flex-col space-y-1">
                <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
                  {t("admin.shippingAddress")}
                </label>
                <textarea
                  readOnly
                  value={displayValue(order.shipping_address)}
                  className={READONLY_TEXTAREA_CLASS}
                />
              </div>
            </div>
          )}

          {activeTab === "supplier" &&
            ((order.supplier_shipments?.length ?? 0) > 1 ? (
              supplierView ? (
                supplierView.kind === "items" ? (
                  // اقلام سفارش همان تامین‌کننده — همان چیدمان تب «جزئیات سفارش»
                  <div className={TAB_PANEL_CLASS}>
                    <div className="flex min-h-0 flex-1 flex-col">
                      <AdminListWithScrollbarRail
                        contentKey={`supplier-items-${supplierItemRows.length}`}
                      >
                        <DataTable
                          columns={orderItemColumns}
                          data={supplierItemRows}
                          emptyMessage={t("common.noData")}
                          align="start"
                          scrollable={false}
                          stickyHeader
                          compact
                          tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-0"
                          wrapperClassName="rounded-none border-0"
                        />
                      </AdminListWithScrollbarRail>
                    </div>

                    {/* جمع‌بندی همین تامین‌کننده: اقلام + هزینه ارسال خودش؛
                        هزینه ارسال کلی سفارش فقط در تب جزئیات سفارش است */}
                    <div className="shrink-0 rounded-xl border border-gray-100 p-3 dark:border-white/10">
                      <div className="flex flex-col gap-1 text-sm">
                        <div className="flex justify-between text-gray-500 dark:text-gray-300">
                          <span>{t("admin.orderItemsTotal")}</span>
                          <span>{formatMoney(supplierItemsTotal)}</span>
                        </div>
                        <div className="flex justify-between text-gray-500 dark:text-gray-300">
                          <span>{t("admin.orderSummaryShipping")}</span>
                          <span>{formatMoney(supplierShippingTotal)}</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-gray-100 pt-1 font-dana-demibold text-zinc-800 dark:border-white/10 dark:text-white">
                          <span>{t("admin.posFinal")}</span>
                          <span className="text-orange-400 dark:text-orange-300">
                            {formatMoney(
                              supplierItemsTotal + supplierShippingTotal
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // مشخصات همان تامین‌کننده — جای جدول در همان تب (مثل حالت
                  // تک‌تامین‌کننده)؛ بازگشت با دکمهٔ هدر
                  <ShipmentSupplierTab supplierId={supplierView.supplierId} />
                )
              ) : (
                // سفارش چند تامین‌کننده‌ای — جدول وضعیت ارسال؛ کلیک روی ردیف
                // یا نام تامین‌کننده مشخصات او را در همان تب باز می‌کند
                <SupplierShipmentsStatusTable
                  rows={order.supplier_shipments ?? []}
                  onSupplierClick={(id) =>
                    setSupplierView({ supplierId: id, kind: "info" })
                  }
                  onItemsClick={(id) =>
                    setSupplierView({ supplierId: id, kind: "items" })
                  }
                />
              )
            ) : (
              // تک‌تامین‌کننده: همان فرم مشخصات تامین‌کننده با دکمه‌های مدارک در
              // پایین (برای فروشگاه خودی یا بدون مرسوله، StoreInfoTab جایگزین می‌شود)
              <ShipmentSupplierTab supplierId={resolvedSupplierId} />
            ))}

          {activeTab === "adjustments" && (
            <div className={TAB_PANEL_CLASS}>
              {/* زیرتب‌ها — اصلاحیه یا مرجوعی */}
              <div
                className="flex shrink-0 gap-2"
                role="tablist"
                aria-label={t("admin.orderTabAdjustments")}
              >
                {(
                  [
                    { id: "adjustment", labelKey: "admin.orderSubTabAdjustment" },
                    { id: "refund", labelKey: "admin.orderSubTabRefund" },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    role="tab"
                    aria-selected={adjustmentView === sub.id}
                    onClick={() => setAdjustmentView(sub.id)}
                    className={`flex-1 cursor-pointer rounded-xl px-3 py-2 font-dana-medium transition-all text-sm max-lg:px-2 max-lg:py-1.5 max-lg:text-xs max-lg:leading-tight ${
                      adjustmentView === sub.id ? TAB_ACTIVE_CLASS : TAB_IDLE_CLASS
                    }`}
                  >
                    {t(sub.labelKey)}
                  </button>
                ))}
              </div>

              {/* فهرست زیرتبِ فعال — هر دو با هدر ثابت و ریل اسکرول بیرونی */}
              {adjustmentView === "adjustment" ? (
                <AdminAdjustmentNotesPanel orderNumber={orderNumber} />
              ) : (
                <AdminRefundsPanel orderNumber={orderNumber} />
              )}
            </div>
          )}

          {activeTab === "details" && (
            <div className={TAB_PANEL_CLASS}>
              {/* فقط جدول اقلام (ستون تامین‌کننده در جدول) */}
              <div className="flex min-h-0 flex-1 flex-col">
                <AdminListWithScrollbarRail
                  contentKey={`${order.order_number}-${orderItemRows.length}`}
                >
                  <DataTable
                    columns={orderItemColumns}
                    data={orderItemRows}
                    emptyMessage={t("common.noData")}
                    align="start"
                    scrollable={false}
                    stickyHeader
                    compact
                    tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-0"
                    wrapperClassName="rounded-none border-0"
                  />
                </AdminListWithScrollbarRail>
              </div>

              {/* جمع‌بندی — به سبک فرم فروش حضوری */}
              {renderOrderSummary(orderItemsTotal)}
            </div>
          )}
        </div>
      </div>

      {/* مودال ثبت اصلاحیهٔ جدید — از دکمهٔ هدر در تب اصلاحیه‌ها */}
      <AdminAdjustmentNoteCreateModal
        orderNumber={orderNumber}
        open={adjustmentModalOpen}
        onClose={() => setAdjustmentModalOpen(false)}
      />

      {/* مودال ثبت مرجوعی — از دکمهٔ هدر در تب اصلاحیه‌ها؛ شرطی mount می‌شود */}
      {refundModalOpen && (
        <AdminRefundCreateModal
          orderNumber={orderNumber}
          onClose={() => setRefundModalOpen(false)}
        />
      )}
    </div>
  );
}

const SHIPMENT_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "pending", label: "در انتظار تایید" },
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
  delivered: [],
  lost: [],
  canceled: [],
};

/** فیلد وضعیت — همان استایل فیلد شهر/استان در فرم کاربر، فقط بدون پس‌زمینه */
const STATUS_FIELD_CLASS =
  "h-9 min-h-9 w-full min-w-0 cursor-pointer focus:cursor-text rounded-xl border border-gray-200 dark:border-white/20 bg-transparent px-4 py-2 text-xs font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 outline-none transition-all";

/** تغییر وضعیت یک مرسوله از جدول وضعیت ارسال — انتخاب از لیست جستجوپذیر،
 * بدون دکمهٔ ثبت (همان رفتار انتخاب شهر در فرم ویرایش کاربر) */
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

function SupplierShipmentsStatusTable({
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

/**
 * مشخصات فروشگاه برای تب «تامین‌کننده» فرم مشاهده سفارش.
 * منبع داده تنظیمات کلی فروشگاه است (نام، تلفن، ایمیل و آدرس) - نه رکورد
 * تامین‌کنندهٔ کالا؛ اطلاعات تامین‌کنندهٔ واقعی در جدول چندتامین‌کننده‌ای
 * و مودال همان جدول دیده می‌شود.
 */
function StoreInfoTab() {
  const { t, locale } = useLocale();
  const { data: settings, isLoading } = useShopSettingsGrouped();

  if (isLoading && !settings) {
    return <AdminLoadingState />;
  }

  const flat = flattenSettings(settings);
  const text = (key: string) =>
    flat[key] === null || flat[key] === undefined ? "" : String(flat[key]);

  return (
    <div className={TAB_PANEL_CLASS}>
      {/* ردیف اول: نام فروشگاه ۶fr · موبایل ۲fr · ایمیل ۴fr */}
      <div className="grid shrink-0 gap-2.5 sm:grid-cols-[6fr_2fr_4fr]">
        <Input
          label={t("admin.shopName")}
          value={displayValue(text("site_name"))}
          readOnly
          className={READONLY_FIELD_CLASS}
        />
        <Input
          label={t("admin.mobile")}
          value={displayMobile(text("contact_phone"), locale)}
          readOnly
          dir="ltr"
          contentCenter
          className={READONLY_FIELD_CLASS}
        />
        <Input
          label={t("admin.email")}
          value={displayValue(text("site_email"))}
          readOnly
          dir="ltr"
          className={READONLY_FIELD_CLASS}
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col space-y-1">
        <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
          {t("admin.address")}
        </label>
        <textarea
          readOnly
          value={displayValue(text("store_address"))}
          className={SUPPLIER_TEXTAREA_CLASS}
        />
      </div>
    </div>
  );
}

function ShipmentSupplierTab({ supplierId }: { supplierId?: number | null }) {
  const { t, locale } = useLocale();
  const id = supplierId ? String(supplierId) : "";
  const { data: app, isLoading } = useAdminSupplier(id);
  const [previewDoc, setPreviewDoc] = useState<SupplierDocument | null>(null);

  // بدون مرسوله یعنی فروش خود فروشگاه؛ اطلاعات از تنظیمات کلی
  if (!supplierId) {
    return <StoreInfoTab />;
  }

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (!app) {
    return (
      <p className="font-dana text-gray-500">{t("admin.supplierNotFound")}</p>
    );
  }

  // فروشگاه خودی پلتفرم: همان اطلاعات «تنظیمات کلی»، نه رکورد Supplier
  if (app.is_platform_store) {
    return <StoreInfoTab />;
  }

  const documents = app.documents ?? [];
  const { national, business } = splitSupplierDocuments(documents);

  return (
    <div className={TAB_PANEL_CLASS}>
      {/* ردیف اول: نام فروشگاه ۶fr · موبایل ۲fr · ایمیل ۴fr */}
      <div className="grid shrink-0 gap-2.5 sm:grid-cols-[6fr_2fr_4fr]">
        <Input
          label={t("admin.shopName")}
          value={displayValue(app.shop_name)}
          readOnly
          className={READONLY_FIELD_CLASS}
        />
        <Input
          label={t("admin.mobile")}
          value={displayMobile(app.mobile, locale)}
          readOnly
          dir="ltr"
          contentCenter
          className={READONLY_FIELD_CLASS}
        />
        <Input
          label={t("admin.email")}
          value={displayValue(app.email)}
          readOnly
          dir="ltr"
          className={READONLY_FIELD_CLASS}
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col space-y-1">
        <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
          {t("admin.address")}
        </label>
        <textarea
          readOnly
          value={displayValue(app.address)}
          className={SUPPLIER_TEXTAREA_CLASS}
        />
      </div>

      {/* دکمه‌های مدارک — همیشه در پایین فرم؛ اگر مدرکی آپلود نشده باشد
          دکمه‌ها غیرفعال نمایش داده می‌شوند (نه خط تیره) تا چیدمان ثابت بماند. */}
      <div className="mt-auto shrink-0 pt-1">
        <div className="grid gap-2 sm:grid-cols-2">
          <AdminSupplierDocumentActions
            doc={national}
            onView={setPreviewDoc}
            fallbackLabel={t("admin.uploadNationalCardShort")}
          />
          <AdminSupplierDocumentActions
            doc={business}
            onView={setPreviewDoc}
            fallbackLabel={t("admin.uploadBusinessLicenseShort")}
          />
        </div>
      </div>

      <AdminDocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
