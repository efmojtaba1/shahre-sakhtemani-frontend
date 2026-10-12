"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DeliveryTruckIcon } from "@/components/atoms/icons/DeliveryTruckIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminOrders, useBulkShipOrders } from "@/hooks/queries/use-admin-panel";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_ACTION_DANGER } from "@/lib/admin-action-button-styles";
import {
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { formatAmountDigits } from "@/lib/i18n/format";
import {
  isBarcodeDetectorSupported,
  startCameraScan as startCameraScanZX,
  type ScanHandle,
} from "@/lib/barcode-detector";
import type { MockAdminOrder } from "@/data/mock-panel-data";
import { toast } from "react-toastify";

const SCAN_INPUT_ID = "bulk-ship-barcode-input";
const SUBMIT_CLASS =
  "inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-orange-300 px-5 py-2.5 text-sm font-dana-medium text-zinc-800 transition-all hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-900";

/**
 * فقط سفارش‌هایی قابل‌اسکن هستند که هنوز ارسال نشده‌اند
 * (همان قانون ستون «چاپ برچسب مرسوله» در لیست سفارشات).
 */
function isScannable(order: MockAdminOrder) {
  return order.status === "processing";
}

export function AdminBulkShipPanel() {
  const { t, locale, formatDate } = useLocale();
  const { formatMoney, unitLabel } = useCurrency();
  const router = useRouter();
  const { data: orders = [] } = useAdminOrders();
  const bulkShip = useBulkShipOrders();

  const [scannedIds, setScannedIds] = useState<number[]>([]);
  const [scanning, setScanning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraVideoRef = useRef<HTMLVideoElement | null>(null);
  const scanHandleRef = useRef<ScanHandle | null>(null);

  const ordersByCode = useMemo(() => {
    const map = new Map<string, MockAdminOrder>();
    for (const o of orders) {
      if (o.barcode) map.set(o.barcode.trim(), o);
      if (o.order_number) map.set(o.order_number.trim(), o);
    }
    return map;
  }, [orders]);

  const scannedOrders = useMemo(
    () =>
      scannedIds
        .map((id) => orders.find((o) => o.id === id))
        .filter(Boolean) as MockAdminOrder[],
    [scannedIds, orders]
  );

  const focusScanInput = useCallback(() => {
    requestAnimationFrame(() => inputRef.current?.focus());
  }, []);

  const addScannedCode = useCallback(
    (rawCode: string) => {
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
      setScannedIds((prev) => {
        if (prev.includes(found.id)) {
          toast.info(t("admin.bulkShipDuplicate"));
          return prev;
        }
        toast.success(
          `${found.order_number} — ${t("admin.bulkShipScannedList")}`
        );
        return [...prev, found.id];
      });
      focusScanInput();
    },
    [ordersByCode, t, focusScanInput]
  );

  async function startCameraScan() {
    if (bulkShip.isPending || scanning) return;
    if (!isBarcodeDetectorSupported()) {
      toast.error(t("admin.trackingModal.barcodeUnsupported"));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setScanning(true);

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 0);
      });

      const video = cameraVideoRef.current;
      if (!video) throw new Error("video_unavailable");

      video.srcObject = stream;
      await video.play();

      scanHandleRef.current = await startCameraScanZX(video, (code) => {
        stopCameraScan();
        addScannedCode(code);
      });
    } catch {
      stopCameraScan();
      toast.error(t("admin.trackingModal.cameraDenied"));
    }
  }

  function stopCameraScan() {
    scanHandleRef.current?.stop();
    scanHandleRef.current = null;
    if (cameraStreamRef.current) {
      cameraStreamRef.current
        .getTracks()
        .forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    setScanning(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const input = e.currentTarget;
    addScannedCode(input.value);
    input.value = "";
  }

  function removeScanned(id: number) {
    setScannedIds((prev) => prev.filter((x) => x !== id));
  }

  async function handleBulkShip() {
    if (scannedIds.length === 0 || bulkShip.isPending) return;
    const count = scannedIds.length;
    try {
      await bulkShip.mutateAsync({ orderIds: scannedIds });
      setScannedIds([]);
      toast.success(t("admin.bulkShipSuccess", { count }));
      router.push("/admin/orders");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("common.error"));
    }
  }

  const columns = useMemo(() => {
    return [
      {
        key: "order_number",
        header: t("admin.orderNumber"),
        align: "start" as const,
        className:
          "max-lg:w-[26%] max-lg:min-w-0 max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (r: MockAdminOrder) => (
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
        render: (r: MockAdminOrder) => (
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
        render: (r: MockAdminOrder) => (
          <span className="inline-block text-orange-300 max-lg:hidden lg:inline">
            {r.customer}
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
          "max-lg:w-[20%] max-lg:min-w-0 max-lg:whitespace-normal max-lg:px-1 max-lg:py-2 max-lg:text-xs",
        render: (r: MockAdminOrder) => (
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
        className: "max-lg:w-[17%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2",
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
        className:
          "max-lg:w-[15%] max-lg:min-w-0 max-lg:px-0.5 max-lg:py-2 max-lg:text-xs",
        render: (r: MockAdminOrder) => (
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
        render: (r: MockAdminOrder) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              removeScanned(r.id);
            }}
            disabled={bulkShip.isPending}
            aria-label={t("common.delete")}
            title={t("common.delete")}
            className={`${ADMIN_ACTION_DANGER} inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg`}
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
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <DeliveryTruckIcon
            className="h-8 w-8 shrink-0 text-orange-300"
          />
          <div>
            <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
              {t("admin.bulkShipTitle")}
            </h1>
            <p className="mt-0.5 text-xs font-dana text-gray-500 dark:text-gray-400">
              {t("admin.bulkShipHint")}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => router.push("/admin/orders")}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("admin.orders")}</span>
        </button>
      </div>

      <div className="shrink-0">
        <div className="flex items-stretch gap-2">
          <div className="relative min-w-0 flex-1 [&_input]:min-h-11">
            <label
              htmlFor={SCAN_INPUT_ID}
              className="mb-1.5 block text-sm font-dana-medium text-zinc-700 dark:text-white"
            >
              {t("admin.barcode")}
            </label>
            <input
              ref={inputRef}
              id={SCAN_INPUT_ID}
              dir="ltr"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              placeholder={t("admin.bulkShipScanPlaceholder")}
              onKeyDown={handleKeyDown}
              disabled={scanning}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 disabled:opacity-50 dark:border-white/20 dark:bg-zinc-800 dark:text-white"
            />
          </div>
          <div className="flex shrink-0 items-end">
            {scanning ? (
              <button
                type="button"
                onClick={stopCameraScan}
                aria-label={t("admin.trackingModal.stopScan")}
                title={t("admin.trackingModal.stopScan")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-200 text-red-500 transition-colors hover:bg-red-100 dark:border-red-500/20 dark:hover:bg-red-500/15"
              >
                <Icon name="x-mark" className="h-5 w-5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startCameraScan()}
                disabled={bulkShip.isPending}
                aria-label={t("admin.trackingModal.scanBarcode")}
                title={t("admin.trackingModal.scanBarcode")}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
              >
                <Icon
                  name="barcode-scanner"
                  className="h-5 w-5 shrink-0"
                />
              </button>
            )}
          </div>
        </div>
      </div>

      {scanning ? (
        <div className="space-y-2">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-black dark:border-white/10">
            <video
              ref={cameraVideoRef}
              className="aspect-[4/3] w-full object-cover"
              playsInline
              muted
            />
          </div>
          <p className="text-sm font-dana text-orange-300">
            {t("admin.trackingModal.scanningHint")}
          </p>
        </div>
      ) : null}

      <div className="flex shrink-0 items-center justify-between">
        <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          {t("admin.bulkShipScannedList")} ({scannedOrders.length})
        </span>
        {scannedIds.length > 0 ? (
          <button
            type="button"
            onClick={() => setScannedIds([])}
            disabled={bulkShip.isPending}
            className="text-xs font-dana text-gray-400 transition-colors hover:text-red-500 disabled:opacity-50"
          >
            {t("common.clear")}
          </button>
        ) : null}
      </div>

      <AdminListWithScrollbarRail
        contentKey={`bulk-ship-${scannedIds.length}`}
      >
        <DataTable
          columns={columns}
          data={scannedOrders}
          emptyMessage={t("admin.bulkShipEmpty")}
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full max-lg:table-fixed lg:min-w-[32rem]"
        />
      </AdminListWithScrollbarRail>

      <div className="flex shrink-0 justify-end gap-2">
        <button
          type="button"
          onClick={() => void handleBulkShip()}
          disabled={scannedIds.length === 0 || bulkShip.isPending}
          className={SUBMIT_CLASS}
        >
          <DeliveryTruckIcon className="h-5 w-5 shrink-0" />
          {bulkShip.isPending
            ? t("common.loading")
            : t("admin.bulkShipSubmit", { count: scannedIds.length })}
        </button>
      </div>
    </div>
  );
}
