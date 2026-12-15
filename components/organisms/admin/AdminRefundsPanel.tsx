"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useEffect, useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ADMIN_FINANCE_UI_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatIntegerDigits, normalizeNumberSeparators } from "@/lib/i18n/format";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useApproveRefund,
  useCreateRefund,
  useOrderItemsForRefund,
  useRecordRefundPayout,
  useRefunds,
  useRejectRefund,
  type RefundRow,
} from "@/hooks/queries/use-admin-finance";

/**
 * مودال ثبت مرجوعی سفارش — قلم‌به‌قلم با برگشت موجودی انبار و سند حسابداری.
 * از دکمهٔ «ثبت مرجوعی» کنار «اصلاحیه جدید» در تب اصلاحیه‌های فرم مشاهدهٔ سفارش
 * باز می‌شود (شرطی mount می‌شود تا کوئری اقلام فقط هنگام باز بودن بیاید).
 */
export function AdminRefundCreateModal({
  orderNumber,
  onClose,
}: {
  orderNumber: string;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: items = [] } = useOrderItemsForRefund(orderNumber);
  const create = useCreateRefund(orderNumber);

  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  // بستن با Escape + قفل اسکرول پس‌زمینه
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !create.isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
    // create.isPending فقط برای غیرفعال‌بودن دکمه‌هاست — شنوندهٔ Escape نیازی به آن ندارد
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  const submit = () => {
    setError("");
    const payload = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => ({ order_item_id: Number(itemId), quantity: qty }));
    if (payload.length === 0) {
      setError("حداقل یک قلم با تعداد مثبت انتخاب کنید.");
      return;
    }
    create.mutate(
      { reason: reason || undefined, items: payload },
      {
        onSuccess: () => onClose(),
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-refund-create-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        aria-label={t("common.close")}
        disabled={create.isPending}
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3
            id="admin-refund-create-title"
            className="font-dana-demibold text-sm text-zinc-700 dark:text-white"
          >
            ثبت مرجوعی
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={create.isPending}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.close")}</span>
          </button>
        </div>

        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-4 py-4">
          <p className="text-xs font-dana text-zinc-500 dark:text-gray-400">
            تعداد مرجوعی هر قلم را وارد کنید (۰ = بدون مرجوعی). موجودی انبار برگشت
            داده می‌شود و سند حسابداری ثبت می‌گردد.
          </p>
          <div className="flex flex-col gap-2">
            {items.length === 0 && (
              <p className="text-xs font-dana text-zinc-400">
                قلمی برای این سفارش یافت نشد.
              </p>
            )}
            {items.map((item) => (
              <label
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-zinc-900"
              >
                <span className="font-dana text-zinc-700 dark:text-white">
                  {item.name}
                  {item.variation_name ? ` — ${item.variation_name}` : ""}{" "}
                  <span className="text-zinc-400">
                    (موجود در سفارش: {normalizeNumberSeparators(item.quantity.toLocaleString("fa-IR"))} ×{" "}
                    {formatMoney(item.unit_price)})
                  </span>
                </span>
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  max={item.quantity}
                  value={quantities[item.id] ?? 0}
                  onChange={(e) =>
                    setQuantities((prev) => ({
                      ...prev,
                      [item.id]: Math.min(Number(e.target.value) || 0, item.quantity),
                    }))
                  }
                  className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center dark:border-zinc-600 dark:bg-zinc-800 dark:text-white"
                />
              </label>
            ))}
          </div>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="علت مرجوعی (اختیاری)"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          />
          {error && <p className="text-xs font-dana text-red-500">{error}</p>}
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <Button
            className="!py-1.5 !px-4 !text-xs"
            disabled={create.isPending || items.length === 0}
            onClick={submit}
          >
            {create.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت مرجوعی"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * لیست مرجوعی‌های سفارش — در تب اصلاحیه‌های فرم مشاهدهٔ سفارش، زیر لیست اصلاحیه‌ها.
 * ثبت مرجوعی از مودال AdminRefundCreateModal (دکمهٔ «ثبت مرجوعی» هدر) انجام می‌شود.
 */
const REFUND_STATUS_LABELS: Record<string, string> = {
  requested: "در انتظار بررسی",
  processed: "تایید و استرداد شد",
  rejected: "رد شد",
};

export function AdminRefundsPanel({ orderNumber }: { orderNumber: string }) {
  const { formatDateTime, locale } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: refunds = [], isLoading } = useRefunds(orderNumber);
  const approve = useApproveRefund(orderNumber);
  const reject = useRejectRefund(orderNumber);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [actionError, setActionError] = useState("");
  const payout = useRecordRefundPayout(orderNumber);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [payoutReference, setPayoutReference] = useState("");

  const columns = [
    {
      key: "id",
      header: "شناسه",
      render: (r: RefundRow) => (
        <span dir="ltr">#{formatIntegerDigits(r.id, locale)}</span>
      ),
    },
    {
      key: "amount",
      header: "مبلغ برگشتی",
      render: (r: RefundRow) => <span dir="ltr">{formatMoney(Number(r.amount))}</span>,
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
        <span
          className={
            r.status === "requested"
              ? "text-xs font-bold text-amber-500"
              : r.status === "rejected"
                ? "text-xs font-bold text-red-500"
                : "text-xs font-bold text-emerald-600"
          }
        >
          {r.kind === "exchange" ? "تعویض — " : ""}
          {REFUND_STATUS_LABELS[r.status] ?? r.status}
          {r.payout_status === "pending" && (
            <span className="block text-[11px] font-normal text-amber-500">در انتظار واریز به مشتری</span>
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
      render: (r: RefundRow) => {
        // مرجوعی درگاهی: برگشت خودکار ممکن نیست و ادمین باید واریز را ثبت کند
        if (r.status === "processed" && r.payout_status === "pending") {
          return (
            <div className="flex flex-col gap-1">
              <input
                type="text"
                value={payingId === r.id ? payoutReference : ""}
                onChange={(e) => {
                  setPayingId(r.id);
                  setPayoutReference(e.target.value);
                }}
                placeholder="شماره پیگیری واریز"
                className="w-36 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              <button
                type="button"
                disabled={payout.isPending}
                onClick={() => {
                  setActionError("");
                  payout.mutate(
                    { refundId: r.id, reference: payoutReference },
                    {
                      onSuccess: () => {
                        setPayingId(null);
                        setPayoutReference("");
                      },
                      onError: (e: Error) => setActionError(e.message),
                    }
                  );
                }}
                className="rounded-lg bg-amber-500 px-2 py-1 text-xs font-bold text-white disabled:opacity-60"
              >
                {payout.isPending ? "..." : "ثبت واریز"}
              </button>
            </div>
          );
        }

        if (r.status !== "requested") {
          return <span className="text-xs text-zinc-400">—</span>;
        }
        if (rejectingId === r.id) {
          return (
            <div className="flex flex-col gap-1">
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
                  onClick={() => {
                    setActionError("");
                    reject.mutate(
                      { refundId: r.id, adminNote: rejectNote },
                      {
                        onSuccess: () => {
                          setRejectingId(null);
                          setRejectNote("");
                        },
                        onError: (e: Error) => setActionError(e.message),
                      }
                    );
                  }}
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
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-1">
            <button
              type="button"
              disabled={approve.isPending}
              onClick={() => {
                setActionError("");
                approve.mutate(r.id, {
                  onError: (e: Error) => setActionError(e.message),
                });
              }}
              className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white disabled:opacity-60"
            >
              {approve.isPending
                ? "..."
                : r.kind === "exchange"
                  ? "تایید تعویض"
                  : "تایید و استرداد"}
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
          </div>
        );
      },
    },
    {
      key: "date",
      header: "زمان",
      render: (r: RefundRow) => formatDateTime(r.created_at),
    },
  ];

  return (
    <div className={`admin-order-adjustment-ui flex min-h-0 flex-1 flex-col gap-3 ${ADMIN_FINANCE_UI_CLASS}`}>
      {actionError && <p className="text-xs font-dana text-red-500">{actionError}</p>}
      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : (
        /* مثل فهرست اصلاحیه‌ها: رینگ لیست + ریل اسکرول بیرونی، هدر جدول ثابت */
        <AdminListWithScrollbarRail
          contentKey={`refund-${refunds.length}-${orderNumber}`}
        >
          <DataTable<RefundRow>
            columns={columns}
            data={refunds}
            emptyMessage="مرجوعی برای این سفارش ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
