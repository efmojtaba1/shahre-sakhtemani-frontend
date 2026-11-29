"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DeliveryTruckIcon } from "@/components/atoms/icons/DeliveryTruckIcon";
import { AdminOrderTrackingModal } from "@/components/molecules/admin/AdminOrderTrackingModal";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminOrders, useBulkShipOrder } from "@/hooks/queries/use-admin-panel";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { formatAmountDigits, formatIntegerDigits } from "@/lib/i18n/format";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import type { MockAdminOrder } from "@/data/mock-panel-data";
import { toast } from "react-toastify";

const SCAN_INPUT_ID = "bulk-ship-barcode-input";

/**
 * فقط سفارش‌هایی قابل‌اسکن هستند که هنوز ارسال نشده‌اند
 * (همان قانون ستون «چاپ برچسب مرسوله» در لیست سفارشات).
 */
function isScannable(order: MockAdminOrder) {
  return order.status === "processing";
}

/** سفارشی که در مودال اسکن موبایل به لیست اضافه شده است */
interface MobileScanEntry {
  order: MockAdminOrder;
  /** null = منتظر اسکن کد رهگیری */
  trackingCode: string | null;
  shipped: boolean;
}

export function AdminBulkShipPanel() {
  const { t, locale, formatDate } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const router = useRouter();
  const { data: orders = [] } = useAdminOrders();
  const bulkShip = useBulkShipOrder();
  const isMobileView = useIsMobileView();

  const [shippedOrders, setShippedOrders] = useState<ShippedOrder[]>([]);
  const [trackingModalOpen, setTrackingModalOpen] = useState(false);
  const [trackingOrder, setTrackingOrder] = useState<MockAdminOrder | null>(null);

  const [mobileScanEntries, setMobileScanEntries] = useState<MobileScanEntry[]>([]);
  const mobileScanBusyRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingMobileScanRef = useRef<MobileScanEntry[]>([]);

  const ordersByCode = useMemo(() => {
    const map = new Map<string, MockAdminOrder>();
    for (const o of orders) {
      if (o.barcode) map.set(o.barcode.trim(), o);
      if (o.order_number) map.set(o.order_number.trim(), o);
    }
    return map;
  }, [orders]);

  const focusScanInput = useCallback(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const handleMobileScan = useCallback(async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code || mobileScanBusyRef.current) return;

    const pendingEntry = pendingMobileScanRef.current.find((entry) => !entry.shipped);
    if (pendingEntry) {
      if (
        code === pendingEntry.order.barcode?.trim() ||
        code === pendingEntry.order.order_number.trim()
      ) {
        return;
      }
      mobileScanBusyRef.current = true;
      pendingMobileScanRef.current = pendingMobileScanRef.current.map((entry) =>
        entry.order.id === pendingEntry.order.id ? { ...entry, trackingCode: code } : entry
      );
      setMobileScanEntries(pendingMobileScanRef.current);
      try {
        await bulkShip.mutateAsync({
          orderCode: pendingEntry.order.barcode ?? pendingEntry.order.order_number,
          trackingCode: code,
        });
        pendingMobileScanRef.current = pendingMobileScanRef.current.map((entry) =>
          entry.order.id === pendingEntry.order.id ? { ...entry, shipped: true } : entry
        );
        setMobileScanEntries(pendingMobileScanRef.current);
        setShippedOrders((entries) => entries.some((entry) => entry.id === pendingEntry.order.id)
          ? entries
          : [{ ...pendingEntry.order, status: "shipped", tracking_code: code }, ...entries]);
        toast.success(`${pendingEntry.order.order_number} — ${t("admin.bulkShipShipped")}`);
      } catch (error) {
        pendingMobileScanRef.current = pendingMobileScanRef.current.map((entry) =>
          entry.order.id === pendingEntry.order.id ? { ...entry, trackingCode: null } : entry
        );
        setMobileScanEntries(pendingMobileScanRef.current);
        toast.error(error instanceof Error ? error.message : t("common.error"));
      } finally {
        mobileScanBusyRef.current = false;
      }
      return;
    }

    const order = ordersByCode.get(code);
    if (!order) {
      toast.error(t("admin.bulkShipOrderNotFound"));
      return;
    }
    if (!isScannable(order)) {
      toast.warning(t("admin.bulkShipAlreadyShipped"));
      return;
    }
    if (shippedOrders.some((entry) => entry.id === order.id) ||
      pendingMobileScanRef.current.some((entry) => entry.order.id === order.id)) {
      toast.info(t("admin.bulkShipDuplicate"));
      return;
    }
    const nextEntries = [...pendingMobileScanRef.current, { order, trackingCode: null, shipped: false }];
    pendingMobileScanRef.current = nextEntries;
    setMobileScanEntries(nextEntries);
  }, [bulkShip, ordersByCode, shippedOrders, t]);

  const handleTrackingSubmit = useCallback(
    async (trackingCode: string) => {
      if (!trackingOrder) return;
      const order = trackingOrder;
      try {
        await bulkShip.mutateAsync({
          orderCode: order.barcode ?? order.order_number,
          trackingCode,
        });
        setShippedOrders((prev) => {
          if (prev.some((x) => x.id === order.id)) return prev;
          return [
            { ...order, status: "shipped", tracking_code: trackingCode },
            ...prev,
          ];
        });
        toast.success(
          `${order.order_number} — ${t("admin.bulkShipShipped")}`
        );
        setTrackingModalOpen(false);
        setTrackingOrder(null);
        focusScanInput();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : t("common.error"));
        // مودال باز می‌مانَد تا کاربر کد را اصلاح کند
      }
    },
    [bulkShip, trackingOrder, t, focusScanInput]
  );

  const addScannedCode = useCallback(
    (rawCode: string) => {
      if (isMobileView) {
        void handleMobileScan(rawCode);
        return;
      }
      const code = rawCode.trim();
      if (!code) return;
      const found = ordersByCode.get(code);
      if (!found) {
        toast.error(t("admin.bulkShipOrderNotFound"));
        focusScanInput();
        return;
      }
      if (!isScannable(found)) {
        toast.warning(t("admin.bulkShipAlreadyShipped"));
        focusScanInput();
        return;
      }
      if (shippedOrders.some((x) => x.id === found.id)) {
        toast.info(t("admin.bulkShipDuplicate"));
        focusScanInput();
        return;
      }
      // مودال کد رهگیری همین حالا باز می‌شود
      setTrackingOrder(found);
      setTrackingModalOpen(true);
    },
    [handleMobileScan, isMobileView, ordersByCode, shippedOrders, t, focusScanInput]
  );

  function handleCameraScan(code: string) {
    addScannedCode(code);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const input = e.currentTarget;
    addScannedCode(input.value);
    input.value = "";
  }

  const columns = useMemo(() => {
    return [
      {
        key: "order_number",
        header: t("admin.orderNumber"),
        align: "start" as const,
        className:
          "max-lg:w-[26%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (r: ShippedOrder) => (
          <span className="inline-block text-orange-300 max-lg:block max-lg:max-w-full max-lg:truncate max-lg:text-xs">
            {r.order_number}
          </span>
        ),
      },
      {
        key: "barcode",
        header: t("admin.barcode"),
        align: "start" as const,
        className: "max-lg:hidden lg:px-3 lg:py-2",
        render: (r: ShippedOrder) => (
          <span
            dir="ltr"
            className="inline-block font-dana tabular-nums text-zinc-500 dark:text-gray-400 lg:text-xs"
          >
            {r.barcode ?? "—"}
          </span>
        ),
      },
      {
        key: "customer",
        header: t("admin.customer"),
        align: "start" as const,
        className:
          "max-lg:w-0 max-lg:max-w-0 max-lg:min-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]",
        render: (r: ShippedOrder) => (
          <span className="inline-block text-orange-300 max-lg:hidden lg:inline">
            {r.customer}
          </span>
        ),
      },
      {
        key: "tracking_code",
        header: t("admin.trackingCode"),
        align: "start" as const,
        className:
          "max-lg:w-[20%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (r: ShippedOrder) => (
          <span
            dir="ltr"
            className="inline-block font-dana tabular-nums text-emerald-600 dark:text-emerald-400"
          >
            {r.tracking_code}
          </span>
        ),
      },
      {
        key: "total",
        header: (
          <>
            <span className="hidden lg:inline">{t("admin.amount")}</span>
            <span className="flex flex-col items-center gap-0.5 leading-tight lg:hidden">
              <span>{t("admin.amount")}</span>
              <span className="text-[10px] font-dana font-normal text-gray-500 dark:text-gray-400">
                ({unitLabel})
              </span>
            </span>
          </>
        ),
        align: "center" as const,
        className:
          "max-lg:w-[16%] max-lg:min-w-0 max-lg:whitespace-normal max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (r: ShippedOrder) => (
          <>
            <span className="inline-block lg:hidden" dir="ltr">
              {formatAmountDigits(r.total, locale)}
            </span>
            <span className="hidden lg:inline">{formatMoney(r.total)}</span>
          </>
        ),
      },
      {
        key: "status",
        header: t("admin.status"),
        align: "center" as const,
        className: "max-lg:w-[14%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2",
        render: (r: ShippedOrder) => (
          <StatusBadge
            status={r.status}
            className="whitespace-nowrap max-lg:px-1.5 max-lg:py-0.5 max-lg:text-[10px] max-lg:leading-tight"
          />
        ),
      },
      {
        key: "date",
        header: t("admin.date"),
        align: "center" as const,
        className:
          "max-lg:w-[15%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:text-xs",
        render: (r: ShippedOrder) => (
          <span
            dir="ltr"
            className="inline-block tabular-nums max-lg:text-[10px]"
          >
            {formatDate(r.created_at)}
          </span>
        ),
      },
      {
        key: "remove",
        header: t("common.delete"),
        align: "center" as const,
        className:
          "max-lg:w-[14%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:whitespace-nowrap",
        render: (r: ShippedOrder) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShippedOrders((prev) => prev.filter((x) => x.id !== r.id));
            }}
            disabled={bulkShip.isPending}
            aria-label={t("common.delete")}
            title={t("common.delete")}
            className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-red-200 text-red-500 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/20 dark:hover:bg-red-500/15"
          >
            <Icon name="trash" className="h-4 w-4 shrink-0" />
          </button>
        ),
      },
    ];
  }, [
    t,
    formatMoney,
    formatDate,
    locale,
    unitLabel,
    bulkShip.isPending,
  ]);

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <DeliveryTruckIcon
              className="h-8 w-8 shrink-0 text-orange-300 max-lg:hidden"
            />
            <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
              {t("admin.bulkShipTitle")}
            </h1>
          </div>
          {/* متن راهنما فقط دسکتاپ — زیر عنوان، هم‌تراز با متن عنوان (ps-10 = آیکون 32 + فاصله 8) */}
          <p className="mt-0.5 hidden ps-10 text-xs font-dana text-gray-500 dark:text-gray-400 lg:block">
            {t("admin.bulkShipHint")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {/* بج شمارش ارسال‌شده‌ها — فقط دسکتاپ؛ موبایل بج خودش را داخل مودال اسکن دارد */}
          {shippedOrders.length > 0 && (
            <span
              title={t("admin.bulkShipShippedList")}
              className="badge-center hidden shrink-0 rounded-full bg-orange-500 px-2.5 py-1 text-xs font-dana-demibold text-white lg:inline-flex lg:items-center"
            >
              {formatIntegerDigits(shippedOrders.length, locale)}
            </span>
          )}
          <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("admin.orders")}</span>
        </button>
        </div>
      </div>

      <div className="shrink-0">
        <div className="relative min-w-0 [&_input]:min-h-11">
          <label
            htmlFor={SCAN_INPUT_ID}
            className="mb-1.5 hidden text-sm font-dana-medium text-zinc-700 dark:text-white lg:block"
          >
            {t("admin.barcode")}
          </label>
          {/* ذرهبین سمت راست فیلد، فاصله، سپس متن راهنما، و بارکد در گوشهٔ
              سمت چپ. موقعیتها فیزیکی (right/left) هستند تا تحت تأثیر dir
              والد RTL قرار نگیرند. */}
          <div className="relative">
            <input
              ref={inputRef}
              id={SCAN_INPUT_ID}
              dir="ltr"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder={t("admin.bulkShipScanPlaceholder")}
              onKeyDown={handleKeyDown}
              disabled={bulkShip.isPending}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white ps-12 pe-10 text-right text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 disabled:opacity-50 dark:border-white/20 dark:bg-zinc-800 dark:text-white"
            />
            {/* آیکون ذره‌بین استاندارد سایر فرم‌ها — جای قبلی بارکد (راست) */}
            <svg
              className="pointer-events-none absolute inset-y-0 right-3 z-10 h-5 w-5 self-center text-gray-400 dark:text-gray-300"
              aria-hidden
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
              />
            </svg>
            <span className="absolute inset-y-0 left-1 z-10 flex items-center">
              <AdminBarcodeScanButton
                continuous={isMobileView}
                headerEnd={isMobileView ? (
                  <span className="badge-center rounded-full bg-orange-500 px-3 py-1 text-sm font-dana-demibold text-white">
                    {mobileScanEntries.filter((entry) => entry.shipped).length}
                  </span>
                ) : undefined}
                scanPanel={isMobileView ? (close) => (
                  <div className="flex min-h-0 flex-col gap-3 p-4">
                    <p className="shrink-0 text-sm font-dana-demibold text-white">{t("admin.bulkShipScannedList")}</p>
                    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
                      {mobileScanEntries.map((entry) => (
                        <div key={entry.order.id} className="flex items-center justify-between gap-3 rounded-xl bg-white/10 px-3 py-2 text-white">
                          <span className="truncate font-dana text-sm">{entry.order.order_number}</span>
                          <span className="shrink-0 text-xs text-orange-200">
                            {entry.shipped ? entry.trackingCode : t("admin.trackingCode")}
                          </span>
                        </div>
                      ))}
                      {mobileScanEntries.length === 0 ? <p className="text-center font-dana text-sm text-white/70">{t("admin.bulkShipEmpty")}</p> : null}
                    </div>
                    <button type="button" onClick={close} className="min-h-11 shrink-0 rounded-xl bg-orange-500 px-4 font-dana-demibold text-white">
                      {t("common.close")}
                    </button>
                  </div>
                ) : undefined}
                onScan={(code) => {
                  handleCameraScan(code);
                }}
              />
            </span>
          </div>
        </div>
      </div>

      <AdminListWithScrollbarRail
        contentKey={`bulk-ship-${shippedOrders.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={shippedOrders}
          emptyMessage={t("admin.bulkShipEmpty")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem]"
        />
      </AdminListWithScrollbarRail>

      <AdminOrderTrackingModal
        open={trackingModalOpen}
        isSubmitting={bulkShip.isPending}
        onClose={() => {
          if (!bulkShip.isPending) {
            setTrackingModalOpen(false);
            setTrackingOrder(null);
            focusScanInput();
          }
        }}
        onSubmit={handleTrackingSubmit}
      />

    </div>
  );
}

/** سفارشی که در جلسهٔ ارسال گروهی ارسال شده است */
interface ShippedOrder extends MockAdminOrder {
  tracking_code: string;
}
