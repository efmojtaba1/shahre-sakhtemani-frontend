"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import { AdminPrintIcon } from "@/components/atoms/icons/AdminPrintIcon";
import { DeliveryTruckIcon } from "@/components/atoms/icons/DeliveryTruckIcon";
import { AdminListExportActions } from "@/components/molecules/admin/AdminListExportActions";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { useAdminDateRangeFilter } from "@/hooks/use-admin-date-range-filter";
import { renderAdminOrderStatusFilterChipLabel } from "@/components/molecules/admin/AdminOrderStatusFilterChipLabel";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import {
  AdminOrderDetailPanel,
  parseAdminOrderDetailTab,
  type AdminOrderDetailTabId,
} from "@/components/organisms/admin/AdminOrderDetailPanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_PRINT_ICON_BTN_CLASS } from "@/lib/admin-list-export-styles";
import {
  formatAdminOrderCustomer,
  isAdminOrderCustomerPhone,
} from "@/lib/admin-user-display";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminOrders } from "@/hooks/queries/use-admin-panel";
import {
  ADMIN_ORDER_STATUS_FILTERS,
  filterAdminOrders,
  filterAdminOrdersByStatus,
  type AdminOrderStatusFilter,
} from "@/lib/admin-order-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import {
  printShippingLabelForOrder,
  printShippingLabelsForOrders,
} from "@/lib/admin-order-shipping-label-print";
import {
  downloadAdminTableListExcel,
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-export";
import { orderNeedsShippingLabelAction } from "@/lib/admin-order-status";
import { formatAmountDigits } from "@/lib/i18n/format";
import type { MockAdminOrder } from "@/data/mock-panel-data";

interface AdminOrdersPanelProps {
  initialOrderNumber?: string;
  initialTab?: AdminOrderDetailTabId;
}

/**
 * ارتفاع ثابت ردیف‌های لیست سفارش‌ها در دسکتاپ.
 * ستون «چاپ لیبل» فقط در فیلتر «در حال پردازش» رندر می‌شود و دکمهٔ آن
 * (py-2 + آیکون h-5 = 36px با پدینگ py-3.5 سلول = 64px) ردیف را از بقیهٔ
 * فیلترها بلندتر می‌کرد؛ این حداقل ارتفاع همان ارتفاع را در همهٔ فیلترها
 * حفظ می‌کند تا ردیف‌ها با تغییر فیلتر جابه‌جا نشوند.
 */
const ORDER_ROW_MIN_HEIGHT_CLASS = "lg:[&_tbody_td]:h-16";

export function AdminOrdersPanel({
  initialOrderNumber,
  initialTab,
}: AdminOrdersPanelProps) {
  const { t, locale, formatDateTime, formatDate } = useLocale();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const amountColumnHeader = `${t("admin.amount")} (${unitLabel})`;
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<AdminOrderStatusFilter>("processing");
  /** فیلتر نوع سفارش (کانال) — آنلاین/حضوری؛ کلیک دوباره برمی‌گرداند به همه */
  const [channelFilter, setChannelFilter] = useState<
    "all" | "online" | "pickup"
  >("all");
  const [labelError, setLabelError] = useState("");
  const [labelPrintPending, setLabelPrintPending] = useState(false);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(
    initialOrderNumber ?? null
  );
  const [detailTab, setDetailTab] = useState<AdminOrderDetailTabId>(
    initialTab ?? "customer"
  );
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(
    null
  );
  const { data: orders = [], isLoading, isError, refetch } = useAdminOrders();
  const panelRootRef = useRef<HTMLDivElement>(null);
  const dateFilter = useAdminDateRangeFilter(panelRootRef, {
    title: t("admin.invoiceDateTitle"),
    prompt: t("admin.invoiceDateRangePrompt"),
  });

  // همگام‌سازی سفارش/تب اولیه از props — حین رندر (جایگزین useEffect)
  const [syncedInitial, setSyncedInitial] = useState<{
    orderNumber: string | undefined;
    tab: AdminOrderDetailTabId | undefined;
  } | null>(null);
  if (
    initialOrderNumber !== syncedInitial?.orderNumber ||
    initialTab !== syncedInitial?.tab
  ) {
    setSyncedInitial({ orderNumber: initialOrderNumber, tab: initialTab });
    if (initialOrderNumber) {
      setSelectedOrderNumber(decodeURIComponent(initialOrderNumber));
    }
    if (initialTab) {
      setDetailTab(initialTab);
    }
  }

  // تب از پارامتر URL وقتی جزئیات باز است — حین رندر (جایگزین useEffect)
  const tabParam = searchParams.get("tab");
  const urlTab = selectedOrderNumber
    ? parseAdminOrderDetailTab(tabParam)
    : undefined;
  const [syncedTabKey, setSyncedTabKey] = useState<string | null>(null);
  const tabSyncKey = `${selectedOrderNumber ?? ""}|${tabParam ?? ""}`;
  if (tabSyncKey !== syncedTabKey) {
    setSyncedTabKey(tabSyncKey);
    if (urlTab) {
      setDetailTab(urlTab);
    }
  }

  const filteredOrders = useMemo(() => {
    const byChannel =
      channelFilter === "all"
        ? orders
        : orders.filter((order) => order.channel === channelFilter);
    const byStatus = filterAdminOrdersByStatus(byChannel, statusFilter);
    const byText = filterAdminOrders(byStatus, searchQuery, (status) =>
      t(`status.${status}`)
    );
    return byText.filter((order) => dateFilter.matchesDate(order.created_at));
  }, [orders, channelFilter, statusFilter, searchQuery, t, dateFilter]);

  function statusFilterLabel(filter: AdminOrderStatusFilter) {
    return renderAdminOrderStatusFilterChipLabel(filter, t);
  }

  const openDetail = (
    orderNumber: string,
    opts?: { tab?: AdminOrderDetailTabId; supplierId?: number }
  ) => {
    setSelectedOrderNumber(orderNumber);
    const tab = opts?.tab ?? "customer";
    setDetailTab(tab);
    if (opts?.supplierId != null) {
      setSelectedSupplierId(opts.supplierId);
    } else {
      setSelectedSupplierId(null);
    }

    const base = `/admin/orders/${encodeURIComponent(orderNumber)}`;
    const url =
      tab !== "customer"
        ? `${base}?tab=${encodeURIComponent(tab)}`
        : base;
    router.push(url, { scroll: false });
  };

  const closeDetail = () => {
    setSelectedOrderNumber(null);
    setDetailTab("customer");
    setSelectedSupplierId(null);
    router.push("/admin/orders", { scroll: false });
  };

  const exportColumns = useMemo((): AdminTableListColumn<MockAdminOrder>[] => {
    return [
      {
        header: t("admin.orderNumber"),
        dir: "ltr",
        value: (r) => r.order_number,
      },
      {
        header: t("admin.orderChannel"),
        align: "center",
        value: (r) =>
          r.channel === "pickup" ? t("admin.pos.pickup") : t("admin.pos.online"),
      },
      {
        header: t("admin.barcode"),
        dir: "ltr",
        barcode: true,
        value: (r) => r.barcode ?? "",
      },
      { header: t("admin.customer"), value: (r) => r.customer },
      {
        header: amountColumnHeader,
        align: "center",
        value: (r) => formatMoneyNoUnit(r.total),
      },
      {
        header: t("admin.status"),
        align: "center",
        value: (r) => t(`status.${r.status}`),
      },
      {
        header: t("admin.date"),
        align: "center",
        dir: "ltr",
        value: (r) => formatDate(r.created_at),
      },
    ];
  }, [t, amountColumnHeader, formatMoneyNoUnit, formatDate]);

  const exportLabels = useMemo(() => {
    return {
      title: t("admin.printOrdersTitle"),
      metaLine: t("admin.printOrdersAt", {
        date: formatDateTime(new Date()),
      }),
      empty: t("common.noData"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    };
  }, [t, formatDateTime]);

  const exportDisabled = filteredOrders.length === 0;
  const showShippingLabelColumn = statusFilter === "processing";
  const ordersNeedingLabelAction = useMemo(
    () => filteredOrders.filter(orderNeedsShippingLabelAction),
    [filteredOrders]
  );

  const shippingLabelLabels = useMemo(
    () => ({
      title: t("admin.printShippingLabelsTitle"),
      metaLine: t("admin.printShippingLabelsAt", {
        date: formatDateTime(new Date()),
      }),
      senderTitle: t("admin.shippingLabelSenderTitle"),
      senderName: t("admin.shippingLabelSenderName"),
      recipientTitle: t("admin.shippingLabelRecipient"),
      mobileTitle: t("admin.shippingLabelMobile"),
      addressTitle: t("admin.shippingLabelAddress"),
      orderNumberTitle: t("admin.orderNumber"),
      barcodeTitle: t("admin.barcode"),
      trackingTitle: t("admin.shippingLabelTracking"),
      itemsTitle: t("admin.shippingLabelItemsCount"),
      noAddress: t("admin.shippingLabelNoAddress"),
      noTracking: t("admin.shippingLabelNoTracking"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printShippingLabelsPreviewHint"),
      empty: t("common.noData"),
    }),
    [t, formatDateTime]
  );

  const handlePrintShippingLabel = useCallback(
    async (orderNumber: string) => {
      setLabelError("");
      setLabelPrintPending(true);
      try {
        const ok = await printShippingLabelForOrder(
          orderNumber,
          shippingLabelLabels,
          locale
        );
        if (!ok) setLabelError(t("admin.shippingLabelPrintError"));
      } catch {
        setLabelError(t("admin.shippingLabelPrintError"));
      } finally {
        setLabelPrintPending(false);
      }
    },
    [shippingLabelLabels, locale, t]
  );

  async function handlePrintAllShippingLabels() {
    setLabelError("");
    setLabelPrintPending(true);
    try {
      const { printed, failed } = await printShippingLabelsForOrders(
        ordersNeedingLabelAction.map((order) => order.order_number),
        shippingLabelLabels,
        locale
      );
      if (printed === 0) {
        setLabelError(t("admin.shippingLabelPrintError"));
      } else if (failed > 0) {
        setLabelError(t("admin.shippingLabelPartialError", { failed }));
      }
    } catch {
      setLabelError(t("admin.shippingLabelPrintError"));
    } finally {
      setLabelPrintPending(false);
    }
  }

  async function handleExportPdf() {
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      await downloadAdminTableListPdf(
        filteredOrders,
        exportColumns,
        exportLabels,
        locale,
        `orders-${stamp}.pdf`
      );
    } catch (err) {
      console.error(err);
      toast.error(t("admin.exportProductsPdfError"));
    }
  }

  function handleExportExcel() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadAdminTableListExcel(
      filteredOrders,
      exportColumns,
      exportLabels,
      `orders-${stamp}.xlsx`
    );
  }

  function handlePrintList() {
    openAdminTableListPrintPreview(
      filteredOrders,
      exportColumns,
      exportLabels,
      locale
    );
  }

  const columns = useMemo(() => {
    const baseColumns = [
      {
        key: "order_number",
        header: t("admin.orderNumber"),
        align: "start" as const,
        className: `min-w-0 px-1 py-2 whitespace-nowrap ${
          showShippingLabelColumn ? "max-lg:w-[28%]" : "max-lg:w-[32%]"
        }`,
        render: (r: MockAdminOrder) => (
          <span className="inline-flex items-center gap-1.5 text-orange-300 max-lg:max-w-full max-lg:truncate max-lg:text-xs">
            <span
              className={`max-lg:truncate ${
                showShippingLabelColumn ? "lg:inline-block lg:max-w-[9rem] lg:truncate" : ""
              }`}
              title={r.order_number}
            >
              {r.order_number}
            </span>
          </span>
        ),
      },
      {
        key: "channel",
        header: t("admin.orderChannel"),
        align: "center" as const,
        className:
          "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (r: MockAdminOrder) =>
          r.channel === "pickup" ? (
            <span className="badge-center hidden max-lg:hidden items-center justify-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 lg:inline-flex">
              {t("admin.pos.pickup")}
            </span>
          ) : (
            <span className="badge-center hidden max-lg:hidden items-center justify-center rounded-full bg-cyan-500/15 px-2 py-0.5 text-[11px] font-medium text-cyan-600 dark:text-cyan-300 lg:inline-flex">
              {t("admin.pos.online")}
            </span>
          ),
      },
      {
        key: "customer",
        header: t("admin.customer"),
        align: "start" as const,
        className:
          "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (r: MockAdminOrder) => (
          <span
            // شماره در متن RTL بدون dir=ltr وارونه می‌شود (۴ رقم آخر اول)
            dir={isAdminOrderCustomerPhone(r.customer) ? "ltr" : undefined}
            className="inline-block text-orange-300 max-lg:hidden lg:inline"
          >
            {formatAdminOrderCustomer(r.customer, locale)}
          </span>
        ),
      },
      {
        key: "total",
        header: amountColumnHeader,
        align: "center" as const,
        className: `min-w-0 whitespace-nowrap ${
          showShippingLabelColumn ? "max-lg:w-[20%]" : "max-lg:w-[24%]"
        } max-lg:px-1 max-lg:py-2 max-lg:text-xs`,
        render: (r: MockAdminOrder) => (
          <>
            <span className="inline-block lg:hidden" dir="ltr">
              {formatAmountDigits(r.total, locale)}
            </span>
            <span className="hidden lg:inline">{formatMoneyNoUnit(r.total)}</span>
          </>
        ),
      },
      {
        key: "status",
        header: t("admin.status"),
        align: "center" as const,
        className: `min-w-0 whitespace-nowrap ${
          showShippingLabelColumn ? "max-lg:w-[16%]" : "max-lg:w-[20%]"
        } max-lg:px-0.5 max-lg:py-2`,
        render: (r: MockAdminOrder) =>
          r.status === "processing" ? (
            <>
              <span className="lg:hidden">
                <StatusBadge
                  status={r.status}
                  label={t("status.processingShort")}
                  className="whitespace-nowrap max-lg:px-1.5 max-lg:py-0.5 max-lg:text-[10px] max-lg:leading-tight"
                />
              </span>
              <span className="hidden lg:inline">
                <StatusBadge status={r.status} />
              </span>
            </>
          ) : (
            <StatusBadge
              status={r.status}
              className="max-lg:px-1.5 max-lg:py-0.5 max-lg:text-[10px] max-lg:leading-tight"
            />
          ),
      },
      {
        key: "date",
        header: t("admin.date"),
        align: "center" as const,
        className: `min-w-0 whitespace-nowrap ${
          showShippingLabelColumn ? "max-lg:w-[18%]" : "max-lg:w-[24%]"
        } max-lg:px-1 max-lg:py-2 max-lg:text-xs`,
        render: (r: MockAdminOrder) => (
          <span dir="ltr" className="inline-block tabular-nums max-lg:text-[10px]">
            {formatDate(r.created_at)}
          </span>
        ),
      },
    ];

    if (!showShippingLabelColumn) return baseColumns;

    return [
      ...baseColumns,
      {
        key: "shipping_label",
        header: (
          <>
            <span className="lg:hidden">
              {t("admin.printShippingLabelShortMobile")}
            </span>
            <span
              className="hidden lg:inline"
              title={t("admin.shippingLabelColumn")}
            >
              {t("admin.printShippingLabelShortMobile")}
            </span>
          </>
        ),
        align: "center" as const,
        className: "min-w-0 whitespace-nowrap max-lg:w-[17%] max-lg:px-0.5 max-lg:py-2",
        render: (r: MockAdminOrder) =>
          orderNeedsShippingLabelAction(r) ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void handlePrintShippingLabel(r.order_number);
              }}
              disabled={labelPrintPending}
              className={`${ADMIN_PRINT_ICON_BTN_CLASS} inline-flex items-center gap-0.5 whitespace-nowrap max-lg:w-full max-lg:justify-center max-lg:px-1 max-lg:py-1 max-lg:text-[10px] max-lg:leading-tight`}
              aria-label={t("admin.printShippingLabel")}
              title={t("admin.printShippingLabel")}
            >
              <AdminPrintIcon className="h-5 w-5 shrink-0 max-lg:h-3.5 max-lg:w-3.5" />
              <span className="lg:hidden whitespace-nowrap">{t("admin.printShippingLabelShortMobile")}</span>
            </button>
          ) : (
            <span className="text-gray-400">—</span>
          ),
      },
    ];
  }, [
    t,
    amountColumnHeader,
    formatMoneyNoUnit,
    formatDate,
    locale,
    showShippingLabelColumn,
    labelPrintPending,
    handlePrintShippingLabel,
  ]);

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.ordersLoadError")}</p>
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

  const showDetail = selectedOrderNumber != null;

  if (showDetail) {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminOrderDetailPanel
          orderNumber={selectedOrderNumber}
          onBack={closeDetail}
          initialTab={detailTab}
          supplierId={selectedSupplierId}
        />
      </div>
    );
  }

  return (
    <div ref={panelRootRef} className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.orders")}
          </h2>
          {labelError && (
            <p className="mt-1 text-xs font-dana text-red-500">
              {labelError}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap">
          <button
            type="button"
            onClick={() => router.push("/admin/orders/bulk-ship")}
            aria-label={t("admin.bulkShipTitle")}
            title={t("admin.bulkShipTitle")}
            className={ADMIN_PRINT_ICON_BTN_CLASS}
          >
            <DeliveryTruckIcon className="h-6 w-auto" />
          </button>
          <AdminListExportActions
            disabled={exportDisabled}
            onPrint={handlePrintList}
            onExportPdf={handleExportPdf}
            onExportExcel={handleExportExcel}
            printAriaLabel={t("admin.printOrdersList")}
            onPrintAllLabels={showShippingLabelColumn && ordersNeedingLabelAction.length > 0 ? () => void handlePrintAllShippingLabels() : undefined}
            printAllLabelsAriaLabel={t("admin.printAllShippingLabels")}
            printAllLabelsPending={labelPrintPending}
          />
        </div>
      </div>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.ordersSearchPlaceholder")}
          placeholderMobile={t("admin.ordersSearchPlaceholderShort")}
          inputClassName="!pe-20"
          endAction={
            <span className="flex items-center gap-0.5">
              <AdminBarcodeScanButton
                onScan={(code) => {
                  setSearchQuery(code);
                  toast.success(t("admin.barcodeScanSuccess"));
                }}
              />
              {dateFilter.calendarButton}
            </span>
          }
          trailing={
            <>
              <button
                type="button"
                aria-pressed={channelFilter === "online"}
                onClick={() =>
                  setChannelFilter((current) =>
                    current === "online" ? "all" : "online"
                  )
                }
                className={`shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-dana transition-all max-lg:hidden ${
                  channelFilter === "online"
                    ? "border-orange-300/50 bg-orange-300/20 text-orange-300 dark:text-orange-200"
                    : "border-gray-200 text-zinc-600 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300 dark:hover:text-orange-200"
                }`}
              >
                {t("admin.pos.online")}
              </button>
              <button
                type="button"
                aria-pressed={channelFilter === "pickup"}
                onClick={() =>
                  setChannelFilter((current) =>
                    current === "pickup" ? "all" : "pickup"
                  )
                }
                className={`shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-dana transition-all max-lg:hidden ${
                  channelFilter === "pickup"
                    ? "border-orange-300/50 bg-orange-300/20 text-orange-300 dark:text-orange-200"
                    : "border-gray-200 text-zinc-600 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300 dark:hover:text-orange-200"
                }`}
              >
                {t("admin.pos.pickup")}
              </button>
              <AdminPanelSearchStatusFilters
                filters={ADMIN_ORDER_STATUS_FILTERS}
                value={statusFilter}
                onChange={setStatusFilter}
                getLabel={statusFilterLabel}
                ariaLabel={t("admin.status")}
                variant="dropdown"
              />
            </>
          }
        />
        {dateFilter.calendarPopover}
      </div>
      <AdminListWithScrollbarRail
        contentKey={`${channelFilter}-${statusFilter}-${searchQuery}-${dateFilter.rangeKey}-${filteredOrders.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredOrders}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName={`min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem] ${ORDER_ROW_MIN_HEIGHT_CLASS}`}
          onRowClick={(row) => openDetail(row.order_number)}
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
