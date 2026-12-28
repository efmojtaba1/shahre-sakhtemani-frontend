"use client";

import { AdminPurchaseInvoicePanel } from "@/components/organisms/admin/AdminPurchaseInvoicePanel";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  ADMIN_FINANCE_UI_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_BARE_STACK_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import {
  usePurchaseOrderAction,
  usePurchaseOrderPayment,
  usePurchaseOrders,
} from "@/hooks/queries/use-admin-finance";
import type { PurchaseOrderRow } from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { formatAmountInputValue } from "@/lib/i18n/format";
import { applyNumericDigitDisplay, parseUnitPrice } from "@/components/organisms/admin/admin-pos/pos-format";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "text-zinc-500" },
  approved: { label: "تأییدشده", cls: "text-blue-500" },
  received: { label: "دریافت‌شده", cls: "text-emerald-600" },
  partial: { label: "دریافت جزئی", cls: "text-amber-700 dark:text-amber-400" },
  cancelled: { label: "ابطال‌شده", cls: "text-red-500" },
};

/** ورودی مبلغ با ارقام محلی و پیش‌نویس خالی‌شدن */
function MoneyInput({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const { locale } = useLocale();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
      {label}
      <input
        type="text"
        inputMode="numeric"
        dir="ltr"
        disabled={disabled}
        value={draft ?? formatAmountInputValue(value, locale, true)}
        onChange={(e) => {
          const display = applyNumericDigitDisplay(e.currentTarget, locale, true);
          setDraft(display);
          onChange(parseUnitPrice(display));
        }}
        onBlur={() => setDraft(null)}
        className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-center text-sm text-zinc-700 outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 disabled:opacity-50 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
      />
    </label>
  );
}

/**
 * پنل فاکتورهای خرید: لیست فاکتورها با تأیید/رسید/ابطال/پرداخت،
 * و فرم ثبت فاکتور خرید (بر مبنای اجزای فرم فروش حضوری).
 *
 * `initialProductId` از لینک پنل محصولات (`/admin/purchase-orders?product=ID`)
 * می‌آید و فرم را با همان محصول باز می‌کند.
 */
export function AdminPurchaseOrdersPanel({
  initialProductId,
  initialFormOpen = false,
}: {
  initialProductId?: number;
  /** فرم ثبت فاکتور مستقیما باز شود (آیتم سایدبار) */
  initialFormOpen?: boolean;
} = {}) {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: rows = [], isLoading } = usePurchaseOrders();
  const action = usePurchaseOrderAction();
  const payment = usePurchaseOrderPayment();
  const [error, setError] = useState("");

  // باز بودن فرم ثبت فاکتور
  const [formOpen, setFormOpen] = useState(Boolean(initialProductId) || initialFormOpen);
  const router = useRouter();

  // فرم «لیست سفارشات خرید» لینکی در سایدبار ندارد؛ به تب خرید صفحه فاکتورها می‌رود
  useEffect(() => {
    if (!formOpen) {
      router.replace("/admin/issued-invoices?tab=purchases");
    }
  }, [formOpen, router]);
  const [productFormFullBleed, setProductFormFullBleed] = useState(false);

  // مودال پرداخت بدهی فاکتور
  const [payFor, setPayFor] = useState<PurchaseOrderRow | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("cash");
  const [payReference, setPayReference] = useState("");
  const [payDate, setPayDate] = useState("");
  const [payError, setPayError] = useState("");

  /** جمع پرداخت‌های یک فاکتور (مبلغ اولیه + پرداخت‌های بعدی) */
  const paidOf = (r: PurchaseOrderRow) =>
    (r.paid_amount ?? 0) + (r.payments ?? []).reduce((sum, p) => sum + p.amount, 0);

  const submitPayment = () => {
    if (!payFor) return;
    setPayError("");
    if (payAmount < 1) {
      setPayError("مبلغ پرداخت را وارد کنید.");
      return;
    }
    payment.mutate(
      {
        id: payFor.id,
        amount: payAmount,
        method: payMethod,
        reference: payReference.trim() || undefined,
        paid_at: payDate || undefined,
      },
      {
        onSuccess: () => setPayFor(null),
        onError: (e: Error) => setPayError(e.message),
      }
    );
  };

  const runAction = (id: number, act: "approve" | "receive" | "cancel") => {
    setError("");
    action.mutate(
      { id, action: act },
      { onError: (e: Error) => setError(e.message) }
    );
  };

  const columns = [
    {
      key: "number",
      header: "شماره خرید",
      render: (r: PurchaseOrderRow) => <span dir="ltr">{r.purchase_number}</span>,
    },
    {
      key: "supplier",
      header: "تأمین‌کننده",
      render: (r: PurchaseOrderRow) => r.party?.name ?? r.supplier?.name ?? `#${r.party_id ?? r.supplier_id}`,
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r: PurchaseOrderRow) => {
        const s = STATUS_LABELS[r.status] ?? { label: r.status, cls: "" };
        return <span className={`text-xs font-dana-medium ${s.cls}`}>{s.label}</span>;
      },
    },
    {
      key: "amount",
      header: "مبلغ کل",
      render: (r: PurchaseOrderRow) => <span dir="ltr">{formatMoney(r.total_amount)}</span>,
    },
    {
      key: "remaining",
      header: "مانده",
      render: (r: PurchaseOrderRow) => {
        const remaining = Math.max(0, r.total_amount - paidOf(r));
        return (
          <span
            dir="ltr"
            className={remaining > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600"}
          >
            {formatMoney(remaining)}
          </span>
        );
      },
    },
    {
      key: "ordered",
      header: "تاریخ سفارش",
      render: (r: PurchaseOrderRow) => (r.ordered_at ? formatDateTime(r.ordered_at) : "—"),
    },
    {
      key: "expected",
      header: "تحویل موردانتظار",
      render: (r: PurchaseOrderRow) => (r.expected_at ? formatDateTime(r.expected_at) : "—"),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: PurchaseOrderRow) => {
        const remaining = Math.max(0, r.total_amount - paidOf(r));
        const canPay =
          remaining > 0 && (r.status === "received" || r.status === "partial");
        if (r.status === "cancelled" || (r.status === "received" && !canPay)) {
          return "—";
        }
        return (
          <div className="flex flex-wrap gap-2">
            {canPay && (
              <Button
                variant="ghost"
                className="!py-1 !px-2 !text-xs"
                onClick={() => {
                  setPayFor(r);
                  setPayAmount(remaining);
                  setPayMethod("cash");
                  setPayReference("");
                  setPayDate("");
                  setPayError("");
                }}
              >
                پرداخت
              </Button>
            )}
            {r.status === "draft" && (
              <Button
                className="!py-1 !px-2 !text-xs"
                disabled={action.isPending}
                onClick={() => runAction(r.id, "approve")}
              >
                تأیید
              </Button>
            )}
            {(r.status === "approved" || r.status === "partial") && (
              <Button
                className="!py-1 !px-2 !text-xs"
                disabled={action.isPending}
                onClick={() => runAction(r.id, "receive")}
              >
                رسید انبار
              </Button>
            )}
            {(r.status === "draft" || r.status === "approved") && (
              <Button
                variant="ghost"
                className="!py-1 !px-2 !text-xs !text-red-500"
                disabled={action.isPending}
                onClick={() => runAction(r.id, "cancel")}
              >
                ابطال
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div
      className={`${
        productFormFullBleed
          ? ADMIN_SIDEBAR_MATCH_BARE_STACK_CLASS
          : ADMIN_SIDEBAR_MATCH_STACK_CLASS
      } ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}
    >
      {formOpen ? (
        <AdminPurchaseInvoicePanel
          initialProductId={initialProductId}
          onCancel={() => {
            setFormOpen(false);
            setProductFormFullBleed(false);
          }}
          onProductFormOpenChange={setProductFormFullBleed}
        />
      ) : (
        <>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
              فاکتورهای خرید
            </h2>
            <Button
              className="!py-1.5 !px-3 !text-xs"
              onClick={() => setFormOpen(true)}
            >
              فاکتور خرید جدید
            </Button>
          </div>

          <p className="shrink-0 text-xs font-dana text-zinc-500 dark:text-gray-400">
            ثبت فاکتور، موجودی انبار را افزایش و سند «موجودی کالا / بدهی تأمین‌کننده» را ثبت می‌کند
          </p>

          {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

          {isLoading ? (
            <AdminLoadingState className="flex-1" />
          ) : (
            <AdminListWithScrollbarRail snapOnMobile contentKey={`pos-${rows.length}`}>
              <DataTable<PurchaseOrderRow>
                columns={columns}
                data={rows}
                emptyMessage="فاکتور خریدی ثبت نشده است."
                wrapperClassName="rounded-none border-0"
                scrollable={false}
                stickyHeader
              />
            </AdminListWithScrollbarRail>
          )}
        </>
      )}

      {/* ثبت پرداخت بدهی فاکتور */}
      {payFor && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl dark:bg-zinc-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-dana-demibold text-base text-zinc-800 dark:text-white">
                ثبت پرداخت فاکتور خرید
              </h3>
              <button
                type="button"
                onClick={() => setPayFor(null)}
                className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
                aria-label="بستن"
              >
                ✕
              </button>
            </div>
            <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
              شماره <span dir="ltr">{payFor.purchase_number}</span> · مانده{" "}
              {formatMoney(Math.max(0, payFor.total_amount - paidOf(payFor)))}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <MoneyInput label="مبلغ پرداخت" value={payAmount} onChange={setPayAmount} />
              <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
                روش پرداخت
                <SelectMenu
                  value={payMethod}
                  onChange={setPayMethod}
                  ariaLabel="روش پرداخت"
                  className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  options={[
                    { value: "cash", label: "نقدی" },
                    { value: "pos", label: "کارتخوان" },
                    { value: "card_to_card", label: "کارت به کارت" },
                    { value: "online", label: "درگاه آنلاین" },
                    { value: "cheque", label: "چک / حواله" },
                  ]}
                />
              </label>
              <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
                شماره چک / پیگیری
                <input
                  type="text"
                  dir="ltr"
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                />
              </label>
              <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
                تاریخ پرداخت
                <input
                  type="date"
                  dir="ltr"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                />
              </label>
            </div>
            {payError && <p className="mt-2 text-xs text-red-500">{payError}</p>}
            <div className="mt-4 flex gap-2">
              <Button
                className="flex-1 !py-2 !text-sm"
                disabled={payment.isPending}
                onClick={submitPayment}
              >
                {payment.isPending ? (
                  <AdminLoadingState variant="dots" className="min-h-6" />
                ) : (
                  "ثبت پرداخت"
                )}
              </Button>
              <Button
                variant="ghost"
                className="!py-2 !text-sm"
                onClick={() => setPayFor(null)}
              >
                انصراف
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
