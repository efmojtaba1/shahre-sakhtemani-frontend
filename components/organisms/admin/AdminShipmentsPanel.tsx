"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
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
import { useAdminShipments } from "@/hooks/queries/use-admin-panel";
import {
  ADMIN_SHIPMENT_STATUS_FILTERS,
  filterAdminShipments,
  filterAdminShipmentsByStatus,
  type AdminShipmentStatusFilter,
} from "@/lib/admin-shipment-search";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import {
  downloadAdminTableListExcel,
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-export";
import type { MockShipment } from "@/data/mock-panel-data";

/** @deprecated از parseAdminOrderDetailTab استفاده کنید */
export function parseShipmentDetailTab(
  tab: string | null | undefined
): AdminOrderDetailTabId | undefined {
  return parseAdminOrderDetailTab(tab);
}

interface AdminShipmentsPanelProps {
  initialOrderNumber?: string;
  initialTab?: AdminOrderDetailTabId;
}

export function AdminShipmentsPanel({
  initialOrderNumber,
  initialTab,
}: AdminShipmentsPanelProps) {
  const { t, locale, formatDateTime } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<AdminShipmentStatusFilter>("shipped");
  const [exportError, setExportError] = useState("");
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(
    initialOrderNumber ?? null
  );
  const [detailTab, setDetailTab] = useState<AdminOrderDetailTabId>(
    initialTab ?? "customer"
  );
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(
    null
  );
  const { data: shipments = [], isLoading, isError, refetch } =
    useAdminShipments();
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

  const selectedShipment = useMemo(
    () =>
      selectedOrderNumber
        ? shipments.find((s) => s.order_number === selectedOrderNumber)
        : undefined,
    [shipments, selectedOrderNumber]
  );

  const resolvedSupplierId =
    selectedSupplierId ?? selectedShipment?.supplier_id ?? null;

  const filteredShipments = useMemo(() => {
    const byStatus = filterAdminShipmentsByStatus(shipments, statusFilter);
    const byText = filterAdminShipments(byStatus, searchQuery, (status) =>
      t(`status.${status}`)
    );
    return byText.filter((shipment) => dateFilter.matchesDate(shipment.created_at));
  }, [shipments, statusFilter, searchQuery, t, dateFilter]);

  function statusFilterLabel(filter: AdminShipmentStatusFilter) {
    return renderAdminOrderStatusFilterChipLabel(filter, t);
  }

  const openDetail = useCallback(
    (
      orderNumber: string,
      opts?: { tab?: AdminOrderDetailTabId; supplierId?: number }
    ) => {
      setSelectedOrderNumber(orderNumber);
      const tab = opts?.tab ?? "customer";
      setDetailTab(tab);
      if (opts?.supplierId != null) {
        setSelectedSupplierId(opts.supplierId);
      } else {
        const row = shipments.find((s) => s.order_number === orderNumber);
        setSelectedSupplierId(row?.supplier_id ?? null);
      }

      const base = `/admin/shipments/${encodeURIComponent(orderNumber)}`;
      const url =
        opts?.tab && opts.tab !== "customer"
          ? `${base}?tab=${encodeURIComponent(opts.tab)}`
          : base;
      router.push(url, { scroll: false });
    },
    [router, shipments]
  );

  const closeDetail = () => {
    setSelectedOrderNumber(null);
    setDetailTab("customer");
    setSelectedSupplierId(null);
    router.push("/admin/shipments", { scroll: false });
  };

  const exportColumns = useMemo((): AdminTableListColumn<MockShipment>[] => {
    return [
      {
        header: t("admin.barcode"),
        dir: "ltr",
        barcode: true,
        value: (r) => r.barcode ?? "",
      },
      {
        header: t("admin.shipmentOrder"),
        dir: "ltr",
        value: (r) => r.order_number,
      },
      { header: t("admin.customer"), value: (r) => r.customer },
      {
        header: t("admin.shipmentDestinationProvince"),
        value: (r) => r.province,
      },
      { header: t("admin.shipmentDestinationCity"), value: (r) => r.city },
      {
        header: t("admin.shipmentTracking"),
        align: "center",
        dir: "ltr",
        value: (r) => r.tracking,
      },
      {
        header: t("admin.status"),
        align: "center",
        value: (r) => t(`status.${r.status}`),
      },
    ];
  }, [t]);

  const exportLabels = useMemo(() => {
    return {
      title: t("admin.printShipmentsTitle"),
      metaLine: t("admin.printShipmentsAt", {
        date: formatDateTime(new Date()),
      }),
      empty: t("common.noData"),
      printNow: t("admin.printProductsNow"),
      previewHint: t("admin.printProductsPreviewHint"),
    };
  }, [t, formatDateTime]);

  const exportDisabled = filteredShipments.length === 0;

  async function handleExportPdf() {
    setExportError("");
    const stamp = new Date().toISOString().slice(0, 10);
    try {
      await downloadAdminTableListPdf(
        filteredShipments,
        exportColumns,
        exportLabels,
        locale,
        `shipments-${stamp}.pdf`
      );
    } catch (err) {
      console.error(err);
      setExportError(t("admin.exportProductsPdfError"));
    }
  }

  function handleExportExcel() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadAdminTableListExcel(
      filteredShipments,
      exportColumns,
      exportLabels,
      `shipments-${stamp}.xlsx`
    );
  }

  function handlePrintList() {
    openAdminTableListPrintPreview(
      filteredShipments,
      exportColumns,
      exportLabels,
      locale
    );
  }

  const columns = useMemo(() => {
    function shipmentStatusMobileLabel(status: MockShipment["status"]): string {
      if (status === "shipped") return t("status.shipped");
      if (status === "delivered") return t("status.deliveredShort");
      const label = t(`status.${status}`);
      return label !== `status.${status}` ? label : status;
    }

    return [
      {
        key: "order_number",
        header: t("admin.shipmentOrder"),
        align: "start" as const,
        className: "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-[32%] max-lg:text-xs",
        render: (r: MockShipment) => (
          <span className="inline-block text-orange-300 max-lg:block max-lg:max-w-full max-lg:truncate max-lg:text-xs">
            {r.order_number}
          </span>
        ),
      },
      {
        key: "customer",
        header: t("admin.customer"),
        align: "start" as const,
        className:
          "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (r: MockShipment) => (
          <button
            type="button"
            className="cursor-pointer text-orange-300 underline-offset-2 transition-colors hover:text-orange-400 hover:underline max-lg:hidden lg:inline"
            onClick={(e) => {
              e.stopPropagation();
              openDetail(r.order_number, { tab: "customer" });
            }}
          >
            {r.customer}
          </button>
        ),
      },
      {
        key: "province",
        header: t("admin.shipmentDestinationProvince"),
        align: "start" as const,
        className:
          "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (r: MockShipment) => (
          <span className="max-lg:hidden lg:inline">{r.province}</span>
        ),
      },
      {
        key: "city",
        header: t("admin.shipmentDestinationCity"),
        align: "start" as const,
        className:
          "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-0 max-lg:max-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (r: MockShipment) => (
          <span className="max-lg:hidden lg:inline">{r.city}</span>
        ),
      },
      {
        key: "tracking",
        header: t("admin.shipmentTracking"),
        align: "center" as const,
        className: "min-w-0 px-1 py-2 whitespace-nowrap max-lg:w-[38%] max-lg:text-xs",
        render: (r: MockShipment) => (
          <span
            dir="ltr"
            className="inline-block tabular-nums max-lg:block max-lg:max-w-full max-lg:truncate max-lg:text-xs"
          >
            {r.tracking}
          </span>
        ),
      },
      {
        key: "status",
        header: t("admin.status"),
        align: "center" as const,
        className:
          "min-w-0 whitespace-nowrap max-lg:w-[30%] max-lg:overflow-hidden max-lg:px-0.5 max-lg:py-2 max-lg:text-xs lg:w-[7.25rem] lg:min-w-[7.25rem] lg:max-w-[7.25rem] lg:shrink-0 lg:overflow-hidden lg:px-1",
        render: (r: MockShipment) => (
          <>
            <span className="flex min-w-0 justify-center lg:hidden">
              <StatusBadge
                status={r.status}
                label={shipmentStatusMobileLabel(r.status)}
                className="max-w-full truncate whitespace-nowrap px-1.5 py-0.5 text-[10px] leading-tight"
              />
            </span>
            <span className="hidden lg:flex lg:max-w-full lg:items-center lg:justify-center">
              <StatusBadge
                status={r.status}
                className="max-w-full shrink-0 truncate whitespace-nowrap lg:px-2"
              />
            </span>
          </>
        ),
      },
    ];
  }, [t, openDetail]);

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.shipmentsLoadError")}</p>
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
          profileTitleKey="admin.shipmentOrderDetailTitle"
          profileTitleShortKey="admin.shipmentOrderDetailTitleShort"
          variant="shipment"
          initialTab={detailTab}
          supplierId={resolvedSupplierId}
        />
      </div>
    );
  }

  return (
    <div ref={panelRootRef} className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.shipments")}
          </h2>
          {exportError && (
            <p className="mt-1 text-xs font-dana text-red-500">{exportError}</p>
          )}
        </div>
        <AdminListExportActions
          disabled={exportDisabled}
          onPrint={handlePrintList}
          onExportPdf={handleExportPdf}
          onExportExcel={handleExportExcel}
          printAriaLabel={t("admin.printShipmentsList")}
        />
      </div>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.shipmentsSearchPlaceholder")}
          placeholderMobile={t("admin.shipmentsSearchPlaceholderShort")}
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
            <AdminPanelSearchStatusFilters
              filters={ADMIN_SHIPMENT_STATUS_FILTERS}
              value={statusFilter}
              onChange={setStatusFilter}
              getLabel={statusFilterLabel}
              ariaLabel={t("admin.status")}
              variant="dropdown"
            />
          }
        />
        {dateFilter.calendarPopover}
      </div>
      <AdminListWithScrollbarRail
        contentKey={`${statusFilter}-${searchQuery}-${dateFilter.rangeKey}-${filteredShipments.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filteredShipments}
          emptyMessage={t("common.noData")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem]"
          onRowClick={(row) => openDetail(row.order_number)}
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
