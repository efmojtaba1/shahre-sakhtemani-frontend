"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import Link from "next/link";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useCreatePurchaseOrder,
  usePurchaseOrderAction,
  usePurchaseOrderPayment,
  usePurchaseOrders,
  useSupplierPurchaseBalance,
  useWarehouses,
} from "@/hooks/queries/use-admin-finance";
import { useAdminSuppliers, useQuickCreateSupplier } from "@/hooks/queries/use-admin-suppliers";
import { useAdminProduct } from "@/hooks/queries/use-admin-products";
import {
  VariationItemPicker,
  type PickedItem,
} from "@/components/organisms/admin/VariationItemPicker";
import type { PurchaseOrderRow } from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { Icon } from "@/components/atoms/Icon";
import { formatAmountInputValue, formatIntegerDigits } from "@/lib/i18n/format";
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
 * پنل سفارشات خرید — فاز ۳: تأیید، رسید انبار و ابطال
 *
 * `initialProductId` از لینک پنل محصولات (`/admin/purchase-orders?product=ID`)
 * می‌آید و سبد اقلام را با تنوع‌های همان محصول از قبل پر می‌کند.
 */
export function AdminPurchaseOrdersPanel({
  initialProductId,
}: {
  initialProductId?: number;
} = {}) {
  const { formatDateTime, locale } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: rows = [], isLoading } = usePurchaseOrders();
  const action = usePurchaseOrderAction();
  const payment = usePurchaseOrderPayment();
  const create = useCreatePurchaseOrder();
  const { data: suppliers = [] } = useAdminSuppliers();
  const [error, setError] = useState("");

  // فرم ایجاد سفارش خرید
  const [formOpen, setFormOpen] = useState(Boolean(initialProductId));
  const [supplierId, setSupplierId] = useState("");
  const [picked, setPicked] = useState<PickedItem[]>([]);
  // سربرگ فاکتور
  const [invoiceType, setInvoiceType] = useState<"cash" | "credit">("cash");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  // انبار مقصد و اطلاعات حمل
  const [warehouseId, setWarehouseId] = useState("");
  const [waybillNumber, setWaybillNumber] = useState("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "pos" | "card_to_card" | "online">("cash");
  // مبالغ پایین سند
  const [discount, setDiscount] = useState(0);
  const [shipping, setShipping] = useState(0);
  const [tax, setTax] = useState(0);
  const [paid, setPaid] = useState(0);
  const [invoicesOpen, setInvoicesOpen] = useState(false);
  // مودال پرداخت بدهی فاکتور
  const [payFor, setPayFor] = useState<PurchaseOrderRow | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("cash");
  const [payReference, setPayReference] = useState("");
  const [payDate, setPayDate] = useState("");
  const [payError, setPayError] = useState("");
  // طرف حساب: جستجو، ثبت سریع و فیلدهای هویتی (مثل فرم فروش حضوری)
  const [partyQuery, setPartyQuery] = useState("");
  const [partyOpen, setPartyOpen] = useState(false);
  const [partyNational, setPartyNational] = useState("");
  const [partyPhone, setPartyPhone] = useState("");
  const [partyEconomic, setPartyEconomic] = useState("");
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickError, setQuickError] = useState("");
  const quickCreate = useQuickCreateSupplier();

  // prefill سبد از محصول انتخاب‌شده در پنل محصولات
  const { data: prefillProduct } = useAdminProduct(
    initialProductId ? String(initialProductId) : ""
  );
  const [prefillApplied, setPrefillApplied] = useState(false);
  if (!prefillApplied && prefillProduct) {
    setPrefillApplied(true);
    const rows: PickedItem[] = (
      (prefillProduct.variations ?? []) as Array<Record<string, unknown>>
    )
      .slice(0, 30)
      .map((v) => {
        const attrs = Array.isArray(v.attributes)
          ? (v.attributes as Array<{ value?: string | null }>)
              .map((a) => a.value)
              .filter(Boolean)
              .join(" / ")
          : "";
        return {
          product_variation_id: Number(v.id),
          label: `${prefillProduct.name}${attrs ? ` — ${attrs}` : ""}`,
          quantity: 1,
          unit_price: Number(v.final_price ?? v.price ?? 0) || 0,
        };
      })
      .filter((r) => Number.isInteger(r.product_variation_id) && r.product_variation_id > 0);
    if (rows.length && picked.length === 0) setPicked(rows);
  }

  const subtotal = picked.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);
  const total = Math.max(0, subtotal - discount + shipping + tax);
  const paidClamped = Math.min(paid, total);
  const remaining = total - paidClamped;
  const selectedSupplier = suppliers.find(
    (sup: { id: number }) => String(sup.id) === supplierId
  ) as
    | {
        id: number;
        mobile?: string;
        business_phone?: string;
        shop_name?: string;
        full_name?: string;
        national_id?: string;
        economic_code?: string;
      }
    | undefined;

  /** انتخاب طرف حساب و پر کردن فیلدهای هویتی */
  const pickSupplier = (sup: NonNullable<typeof selectedSupplier>) => {
    setSupplierId(String(sup.id));
    setPartyQuery(sup.shop_name ?? sup.full_name ?? `#${sup.id}`);
    setPartyNational(sup.national_id ?? "");
    setPartyPhone(sup.mobile ?? sup.business_phone ?? "");
    setPartyEconomic(sup.economic_code ?? "");
    setPartyOpen(false);
    setQuickOpen(false);
  };

  const partySearch = partyQuery.trim();
  const filteredSuppliers = (
    suppliers as Array<{
      id: number;
      shop_name?: string;
      full_name?: string;
      mobile?: string;
      business_phone?: string;
      national_id?: string;
      economic_code?: string;
    }>
  )
    .filter((sup) => {
      if (!partySearch) return true;
      const label = `${sup.shop_name ?? ""} ${sup.full_name ?? ""}`;
      return label.includes(partySearch) || (sup.mobile ?? "").includes(partySearch);
    })
    .slice(0, 8);

  const submitQuickCreate = () => {
    setQuickError("");
    if (!partyQuery.trim()) {
      setQuickError("نام طرف حساب را وارد کنید.");
      return;
    }
    if (!/^09\d{9}$/.test(partyPhone.trim())) {
      setQuickError("شماره تماس باید با ۰۹ شروع شود و ۱۱ رقم باشد.");
      return;
    }
    quickCreate.mutate(
      {
        full_name: partyQuery.trim(),
        mobile: partyPhone.trim(),
        national_id: partyNational.trim() || undefined,
        economic_code: partyEconomic.trim() || undefined,
      },
      {
        onSuccess: (sup) => pickSupplier(sup as NonNullable<typeof selectedSupplier>),
        onError: (e: Error) => setQuickError(e.message),
      }
    );
  };

  const { data: supplierBalance } = useSupplierPurchaseBalance(supplierId);
  const { data: warehouses = [] } = useWarehouses(supplierId || undefined);

  /** جمع پرداخت‌های یک فاکتور (مبلغ اولیه + پرداخت‌های بعدی) */
  const paidOf = (r: PurchaseOrderRow) =>
    (r.paid_amount ?? 0) + (r.payments ?? []).reduce((sum, p) => sum + p.amount, 0);

  // فاکتورهای ثبت‌شده امروز
  const today = new Date().toDateString();
  const todayRows = rows.filter(
    (r: PurchaseOrderRow) => r.created_at && new Date(r.created_at).toDateString() === today
  );

  const resetForm = () => {
    setPicked([]);
    setSupplierId("");
    setInvoiceNumber("");
    setInvoiceDate("");
    setDueAt("");
    setDiscount(0);
    setShipping(0);
    setTax(0);
    setPaid(0);
    setInvoiceType("cash");
    setPaymentMethod("cash");
    setPartyQuery("");
    setPartyNational("");
    setPartyPhone("");
    setPartyEconomic("");
    setQuickOpen(false);
    setWarehouseId("");
    setWaybillNumber("");
    setVehiclePlate("");
  };

  const submitCreate = () => {
    setError("");
    const sid = Number(supplierId);
    if (!Number.isInteger(sid) || sid < 1) {
      setError("طرف حساب (تأمین‌کننده) را انتخاب کنید.");
      return;
    }
    if (picked.length === 0 || picked.some((i) => i.unit_price <= 0)) {
      setError("حداقل یک قلم با بهای واحد مثبت لازم است.");
      return;
    }
    create.mutate(
      {
        supplier_id: sid,
        receive_now: true,
        payment_type: invoiceType,
        payment_method: paidClamped > 0 ? paymentMethod : undefined,
        paid_amount: paidClamped,
        discount_amount: discount,
        shipping_amount: shipping,
        tax_amount: tax,
        invoice_number: invoiceNumber.trim() || undefined,
        invoice_date: invoiceDate || undefined,
        warehouse_id: warehouseId ? Number(warehouseId) : undefined,
        waybill_number: waybillNumber.trim() || undefined,
        vehicle_plate: vehiclePlate.trim() || undefined,
        due_at: invoiceType === "credit" ? dueAt || undefined : undefined,
        items: picked.map((i) => ({
          product_variation_id: i.product_variation_id,
          quantity: i.quantity,
          unit_cost: i.unit_price,
        })),
      },
      {
        onSuccess: () => {
          resetForm();
          setFormOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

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
      render: (r: PurchaseOrderRow) => r.supplier?.name ?? `#${r.supplier_id}`,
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
          remaining > 0 &&
          (r.status === "received" || r.status === "partial");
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
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      {formOpen ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
              فاکتور خرید جدید
            </h2>
            <Button
              variant="ghost"
              className="!py-1.5 !px-3 !text-xs"
              onClick={() => setFormOpen(false)}
            >
              بازگشت به لیست
            </Button>
          </div>

          {/* سربرگ سند: طرف حساب، نوع و مشخصات فاکتور */}
          <div className="grid shrink-0 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                طرف حساب
              </span>
              <div className="relative flex min-w-0 gap-2">
                <input
                  type="text"
                  value={partyQuery}
                  onChange={(e) => {
                    setPartyQuery(e.target.value);
                    setPartyOpen(true);
                    if (
                      supplierId &&
                      e.target.value !== (selectedSupplier?.shop_name ?? selectedSupplier?.full_name ?? "")
                    ) {
                      setSupplierId("");
                    }
                  }}
                  onFocus={() => setPartyOpen(true)}
                  onBlur={() => setTimeout(() => setPartyOpen(false), 150)}
                  placeholder="نام طرف حساب یا شماره تماس…"
                  className="h-[38px] min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                />
                {supplierId && (
                  <Link
                    href={`/admin/suppliers/${supplierId}`}
                    title="ویرایش اطلاعات طرف حساب"
                    className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-gray-200 text-zinc-500 transition hover:border-orange-300 hover:text-orange-400 dark:border-white/10 dark:text-gray-300"
                  >
                    <Icon name="pencil-square" className="h-4 w-4" />
                  </Link>
                )}
                {partyOpen && (
                  <div className="absolute top-full z-40 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg dark:border-white/10 dark:bg-zinc-800">
                    {filteredSuppliers.map((sup) => (
                      <button
                        key={sup.id}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => pickSupplier(sup)}
                        className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-right text-xs text-zinc-700 transition hover:bg-orange-50 dark:text-gray-200 dark:hover:bg-white/5"
                      >
                        <span className="truncate">{sup.shop_name ?? sup.full_name ?? `#${sup.id}`}</span>
                        <span dir="ltr" className="shrink-0 text-[11px] text-gray-400">
                          {sup.mobile ?? sup.business_phone ?? ""}
                        </span>
                      </button>
                    ))}
                    {filteredSuppliers.length === 0 && (
                      <p className="px-3 py-1.5 text-[11px] text-gray-400">
                        طرف حسابی با این نام پیدا نشد.
                      </p>
                    )}
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setQuickOpen(true);
                        setPartyOpen(false);
                      }}
                      className="mt-1 w-full border-t border-gray-100 px-3 py-1.5 text-right text-xs font-dana-medium text-orange-500 transition hover:bg-orange-50 dark:border-white/10 dark:hover:bg-white/5"
                    >
                      + ثبت طرف حساب جدید{partySearch ? `: ${partySearch}` : ""}
                    </button>
                  </div>
                )}
              </div>
              {quickOpen && (
                <div className="grid gap-2 rounded-xl border border-dashed border-orange-300/60 p-2 sm:grid-cols-2">
                  <p className="text-[11px] text-gray-500 sm:col-span-2 dark:text-gray-400">
                    ثبت سریع طرف حساب «{partyQuery || "بدون نام"}»
                  </p>
                  <input
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    value={partyPhone}
                    onChange={(e) => setPartyPhone(e.target.value)}
                    placeholder="۰۹۱۲…"
                    className="h-[34px] rounded-lg border border-gray-200 bg-white px-2 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={10}
                    value={partyNational}
                    onChange={(e) => setPartyNational(e.target.value)}
                    placeholder="کد ملی"
                    className="h-[34px] rounded-lg border border-gray-200 bg-white px-2 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  />
                  <input
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    value={partyEconomic}
                    onChange={(e) => setPartyEconomic(e.target.value)}
                    placeholder="کد اقتصادی"
                    className="h-[34px] rounded-lg border border-gray-200 bg-white px-2 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <Button
                      className="!py-1.5 !px-3 !text-xs"
                      disabled={quickCreate.isPending}
                      onClick={submitQuickCreate}
                    >
                      ثبت
                    </Button>
                    <Button
                      variant="ghost"
                      className="!py-1.5 !px-3 !text-xs"
                      onClick={() => setQuickOpen(false)}
                    >
                      انصراف
                    </Button>
                  </div>
                  {quickError && (
                    <p className="text-[11px] text-red-500 sm:col-span-2">{quickError}</p>
                  )}
                </div>
              )}
              <span className="flex flex-wrap gap-x-3 text-[11px] text-gray-400">
                <span>تلفن: {selectedSupplier?.mobile ?? selectedSupplier?.business_phone ?? "—"}</span>
                {selectedSupplier?.national_id && <span>کد ملی: {selectedSupplier.national_id}</span>}
                {selectedSupplier?.economic_code && (
                  <span>کد اقتصادی: {selectedSupplier.economic_code}</span>
                )}
                {supplierBalance && (
                  <span
                    className={
                      supplierBalance.balance > 0
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-emerald-600 dark:text-emerald-400"
                    }
                  >
                    مانده حساب: {formatMoney(supplierBalance.balance)}
                  </span>
                )}
              </span>
            </div>

            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              شماره فاکتور
              <input
                type="text"
                dir="ltr"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="INV-…"
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 outline-none transition focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              تاریخ فاکتور
              <input
                type="date"
                dir="ltr"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              انبار مقصد
              <SelectMenu
                value={warehouseId}
                onChange={setWarehouseId}
                ariaLabel="انبار مقصد"
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                options={[
                  { value: "", label: "انتخاب انبار…" },
                  ...warehouses.map((w) => ({
                    value: String(w.id),
                    label: w.is_default ? `${w.name} (پیش‌فرض)` : w.name,
                  })),
                ]}
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              شماره بارنامه
              <input
                type="text"
                dir="ltr"
                value={waybillNumber}
                onChange={(e) => setWaybillNumber(e.target.value)}
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
            </label>

            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              پلاک خودرو
              <input
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
            </label>

            <div className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              نوع فاکتور
              <div className="flex h-[38px] gap-1.5">
                {(["cash", "credit"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setInvoiceType(type)}
                    className={
                      "flex-1 rounded-xl text-sm transition " +
                      (invoiceType === type
                        ? "bg-teal-600 font-dana-demibold text-white dark:bg-emerald-500"
                        : "border border-gray-200 text-gray-500 dark:border-white/10 dark:text-gray-300")
                    }
                  >
                    {type === "cash" ? "نقدی" : "نسیه"}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              سررسید (نسیه)
              <input
                type="date"
                dir="ltr"
                disabled={invoiceType !== "credit"}
                value={dueAt}
                onChange={(e) => setDueAt(e.target.value)}
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-zinc-700 disabled:opacity-50 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
            </label>

            <div className="flex min-w-0 items-end sm:col-span-2">
              <button
                type="button"
                onClick={() => setInvoicesOpen(true)}
                className="h-[38px] w-full rounded-xl border border-gray-200 px-3 text-xs text-zinc-600 transition hover:border-orange-300 hover:text-orange-400 dark:border-white/10 dark:text-gray-300"
              >
                فاکتورهای خرید امروز ({formatIntegerDigits(todayRows.length, locale)})
              </button>
            </div>
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-100 dark:border-white/10">
            <VariationItemPicker items={picked} onChange={setPicked} />
          </div>

          {/* جمع سند */}
          <div className="grid shrink-0 gap-2 rounded-2xl border border-gray-100 p-3 dark:border-white/10 sm:grid-cols-3 lg:grid-cols-6">
            <MoneyInput label="تخفیف" value={discount} onChange={setDiscount} />
            <MoneyInput label="هزینه حمل" value={shipping} onChange={setShipping} />
            <MoneyInput label="مالیات و عوارض" value={tax} onChange={setTax} />
            <MoneyInput label="مبلغ پرداختی" value={paidClamped} onChange={setPaid} />
            <label className="flex min-w-0 flex-col gap-1 text-xs text-gray-500 dark:text-gray-400">
              روش پرداخت
              <SelectMenu
                value={paymentMethod}
                onChange={(v) => setPaymentMethod(v as typeof paymentMethod)}
                ariaLabel="روش پرداخت"
                className="h-[38px] w-full rounded-xl border border-gray-200 bg-white px-2 text-sm text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                options={[
                  { value: "cash", label: "نقدی" },
                  { value: "pos", label: "کارتخوان" },
                  { value: "card_to_card", label: "کارت به کارت" },
                  { value: "online", label: "درگاه آنلاین" },
                ]}
              />
            </label>
            <div className="flex flex-col justify-end gap-0.5 text-xs leading-5">
              <span className="text-gray-500 dark:text-gray-400">
                جمع اقلام: <span className="tabular-nums">{formatMoney(subtotal)}</span>
              </span>
              <span className="font-dana-demibold text-sm text-zinc-800 dark:text-white">
                مبلغ سند: <span className="tabular-nums">{formatMoney(total)}</span>
              </span>
              <span className={remaining > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}>
                مانده: <span className="tabular-nums">{formatMoney(remaining)}</span>
              </span>
            </div>
          </div>

          {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

          <div className="flex shrink-0 gap-2">
            <Button
              className="flex-1 !py-2.5 !text-sm"
              disabled={create.isPending}
              onClick={submitCreate}
            >
              {create.isPending ? (
                <AdminLoadingState variant="dots" className="min-h-6" />
              ) : (
                "ثبت فاکتور و رسید انبار"
              )}
            </Button>
            <Button
              variant="ghost"
              className="!py-2.5 !text-sm"
              onClick={() => setFormOpen(false)}
            >
              انصراف
            </Button>
          </div>
        </div>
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

      {/* فاکتورهای خرید ثبت‌شده امروز */}
      {invoicesOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
              <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
                فاکتورهای خرید امروز
              </h3>
              <button
                type="button"
                onClick={() => setInvoicesOpen(false)}
                className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
                aria-label="بستن"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {todayRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  امروز فاکتور خریدی ثبت نشده است.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {todayRows.map((r: PurchaseOrderRow) => {
                    const state = STATUS_LABELS[r.status] ?? { label: r.status, cls: "" };
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-gray-100 px-4 py-3 dark:border-white/10"
                      >
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-dana-medium text-zinc-700 dark:text-white">
                            <span dir="ltr">{r.purchase_number}</span>
                            {r.invoice_number ? ` · ${r.invoice_number}` : ""}
                          </span>
                          <span className="block text-xs text-gray-400">
                            {r.supplier?.name ?? `#${r.supplier_id}`}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className={`text-xs font-dana-medium ${state.cls}`}>{state.label}</span>
                          <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
                            {formatMoney(r.total_amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
