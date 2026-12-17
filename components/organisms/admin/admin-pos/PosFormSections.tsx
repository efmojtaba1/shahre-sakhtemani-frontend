"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";
import { Input } from "@/components/atoms/Input";
import { formatAmountDigits, normalizeAmountDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import type { PosCartItem, PosOrderRevision, PosOrderRevisionSnapshot } from "@/types/pos";
import { formatNationalCodeDisplay, paymentMethodLabel } from "./pos-format";

type Translate = (key: string) => string;
type FormatMoney = (amount: number) => string;

export interface PosCustomer {
  name: string;
  phone: string;
  nationalCode: string;
}

export interface PosCartTotals {
  subtotal: number;
  discount: number;
  taxRate: number;
  tax: number;
  final: number;
  payable: number;
  paid: number;
  due: number;
}

export interface PosNationalCodeInputProps {
  id: string;
  customer: PosCustomer;
  isMobileViewport: boolean;
  locale: LocaleCode;
  searchInputRef: RefObject<HTMLInputElement | null>;
  setCustomer: Dispatch<SetStateAction<PosCustomer>>;
  /** با خروج از فیلد (کد ملی کامل) — شناسایی مشتری ثبت‌شده */
  onBlur?: () => void;
  t: Translate;
}

export function PosNationalCodeInput({
  id, customer, isMobileViewport, locale, searchInputRef, setCustomer, onBlur, t,
}: PosNationalCodeInputProps) {
  return (
    <Input
      id={id}
      label={t("admin.posCustomerNationalCode")}
      dir="ltr"
      contentCenter
      fillHeight={isMobileViewport}
      inputMode="numeric"
      maxLength={10}
      inputClassName="max-lg:text-lg max-lg:h-[42px] max-lg:min-h-0 max-lg:py-1.5"
      className="text-center placeholder:text-center"
      value={formatNationalCodeDisplay(customer.nationalCode, locale)}
      onChange={(e) =>
        setCustomer((c) => ({
          ...c,
          nationalCode: normalizeAmountDigits(e.target.value).replace(
            /\D/g,
            ""
          ).slice(0, 10),
        }))
      }
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (normalizeAmountDigits(customer.nationalCode).replace(/\D/g, "").length === 10) {
            searchInputRef.current?.focus();
          }
        }
      }}
      onBlur={onBlur}
    />
  );
}

export interface PosSaleTypeInnerProps {
  cart: PosCartItem[];
  handleSaleTypeChange: (type: "cash" | "credit") => void;
  issueInvoice: boolean;
  saleType: "cash" | "credit";
  t: Translate;
}

export function PosSaleTypeInner({
  cart, handleSaleTypeChange, issueInvoice, saleType, t,
}: PosSaleTypeInnerProps) {
  return (
    <>
      <span className="shrink-0 font-dana-medium text-sm text-zinc-700 dark:text-white">
        {t("admin.posSaleType")}:
      </span>
      <div className="flex min-h-0 flex-1 items-center gap-1.5">
        {(["cash", "credit"] as const).map((type) => {
          // امانی فقط برای فاکتور رسمی مجاز نیست؛ با برگشت به فاکتور عادی دوباره فعال می‌شود
          const creditLocked = type === "credit" && issueInvoice;
          return (
            <button
              key={type}
              type="button"
              disabled={creditLocked}
              onClick={() => handleSaleTypeChange(type)}
              className={
                // flex-auto مثل دکمه‌های نوع فاکتور — در ستون auto گرید بیرون‌زدگی ندهد
                "flex-auto whitespace-nowrap rounded-xl px-2 py-2 text-sm transition " +
                (creditLocked
                  ? "cursor-not-allowed border border-gray-100 text-gray-300 opacity-60 dark:border-white/5 dark:text-gray-600"
                  : saleType === type
                    ? "bg-teal-600 font-dana-demibold text-white dark:bg-emerald-500"
                    : "border border-gray-200 text-gray-500 dark:border-white/10 dark:text-gray-300")
              }
            >
              {type === "cash"
                ? t("admin.posSaleTypeCash")
                : t("admin.posSaleTypeCredit")}
            </button>
          );
        })}
      </div>
      {saleType === "credit" && cart.some((item) => !item.isCreditSale) && (
        <span className="text-xs text-amber-700 dark:text-amber-400">
          {t("admin.posCreditPriceAlert")}
        </span>
      )}
    </>
  );
}

export interface PosSummaryInnerProps {
  canInjectFinalAmount: boolean;
  cartTotals: PosCartTotals;
  formatMoney: FormatMoney;
  injectFinalAmount: () => void;
  injectPayoutAmount: () => void;
  isEditing: boolean;
  isPayoutMode: boolean;
  isProforma: boolean;
  locale: LocaleCode;
  originalPaid: number;
  overpayAmount: number;
  paymentTarget: number;
  t: Translate;
}

export function PosSummaryInner({
  canInjectFinalAmount, cartTotals, formatMoney, injectFinalAmount, injectPayoutAmount,
  isEditing, isPayoutMode, isProforma, locale, originalPaid, overpayAmount, paymentTarget, t,
}: PosSummaryInnerProps) {
  return (
    <div className="flex flex-col gap-1 text-sm">
      <div className="flex items-baseline justify-between gap-2 text-gray-500 dark:text-gray-300">
        <span className="min-w-0 truncate">جمع کل</span>
        <span className="shrink-0 tabular-nums">{formatMoney(cartTotals.subtotal)}</span>
      </div>
      {cartTotals.discount > 0 && (
        <div className="flex items-baseline justify-between gap-2 text-red-500">
          <span className="min-w-0 truncate">{t("admin.posDiscountTotal")}</span>
          <span className="shrink-0 tabular-nums">{formatMoney(cartTotals.discount)}</span>
        </div>
      )}
      {/* مالیات همیشه نمایش داده می‌شود — حتی با نرخ صفر */}
      <div className="flex items-baseline justify-between gap-2 text-gray-500 dark:text-gray-300">
        <span className="min-w-0 truncate">
          {t("admin.posTax")} ({formatAmountDigits(cartTotals.taxRate, locale)}%)
        </span>
        <span className="shrink-0 tabular-nums">{formatMoney(cartTotals.tax)}</span>
      </div>
      {isEditing && originalPaid > 0 && (
        <div className="flex items-baseline justify-between gap-2 text-emerald-600 dark:text-emerald-400">
          <span className="min-w-0 truncate">{t("admin.posPaid")}</span>
          <span className="shrink-0 tabular-nums">{formatMoney(originalPaid)}</span>
        </div>
      )}
      {/* باقیمانده فقط وقتی نمایش داده می‌شود که واقعاً مانده داشته باشد —
          فاکتور تسویه‌شده در حال ویرایش ردیف صفر نشان نمی‌دهد (پرداخت به مشتری جدا و همیشه نمایش) */}
      {(!isEditing || isPayoutMode || paymentTarget > 0) && (
        <div
          className={`flex items-baseline justify-between gap-2 border-t border-gray-100 pt-1 font-dana-demibold tabular-nums dark:border-white/10 ${
            isPayoutMode
              ? "text-red-500 dark:text-red-400"
              : isEditing && paymentTarget > 0
                ? "text-orange-500 dark:text-orange-300"
              : "text-zinc-800 dark:text-white"
          }`}
        >
          <span>
            {isPayoutMode
              ? t("admin.posOverpayment")
              : isEditing
                ? t("admin.posDue")
                : "قابل پرداخت"}
          </span>
          {isPayoutMode ? (
            <button
              type="button"
              onClick={injectPayoutAmount}
              className="cursor-pointer rounded-lg px-1 font-dana-demibold text-red-500 transition hover:text-red-600 dark:hover:text-red-400"
              title={t("admin.posPayToCustomer")}
              aria-label={t("admin.posPayToCustomer")}
            >
              {formatMoney(overpayAmount)}
            </button>
          ) : (
            <button
              type="button"
              onClick={injectFinalAmount}
              disabled={!canInjectFinalAmount || isProforma}
              title={canInjectFinalAmount ? t("admin.posInjectFinalAmount") : undefined}
              aria-label={canInjectFinalAmount ? t("admin.posInjectFinalAmount") : undefined}
              className={
                canInjectFinalAmount
                  ? "cursor-pointer rounded-lg px-1 font-dana-demibold text-orange-500 transition hover:text-orange-600 dark:text-orange-300 dark:hover:text-orange-200"
                  : "font-dana-demibold"
              }
            >
              {formatMoney(paymentTarget)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export interface PosRevisionSnapshotProps {
  title: string;
  snapshot: PosOrderRevisionSnapshot;
  t: Translate;
  formatMoney: FormatMoney;
}

export function PosRevisionSnapshot({ title, snapshot, t, formatMoney }: PosRevisionSnapshotProps) {
  return (
    <div className="min-w-0 rounded-xl bg-gray-50 p-3 dark:bg-zinc-800/60">
      <h4 className="mb-2 font-dana-demibold text-sm text-zinc-800 dark:text-white">
        {title}
      </h4>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <span className="text-gray-500">{t("admin.posFinal")}</span>
        <span className="text-left">{formatMoney(snapshot.final_amount)}</span>
        <span className="text-gray-500">{t("admin.posPaid")}</span>
        <span className="text-left">{formatMoney(snapshot.paid_amount)}</span>
        <span className="text-gray-500">{t("admin.posDue")}</span>
        <span className="text-left">{formatMoney(snapshot.due_amount)}</span>
        <span className="text-gray-500">{t("admin.posTax")}</span>
        <span className="text-left">{formatMoney(snapshot.tax_amount)}</span>
        <span className="text-gray-500">{t("admin.posDiscountTotal")}</span>
        <span className="text-left">{formatMoney(snapshot.total_discount_amount)}</span>
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2 dark:border-white/10">
        <p className="mb-1 text-xs font-dana-medium text-gray-500">
          {t("admin.posRevisionItems")}
        </p>
        {snapshot.items.map((item, index) => (
          <div
            key={`${item.product_variation_id}-${index}`}
            className="flex justify-between gap-2 py-0.5 text-xs"
          >
            <span className="min-w-0 truncate">
              {item.product_name} {item.variation_name} × {item.quantity}
            </span>
            <span className="shrink-0">{formatMoney(item.total_price)}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 border-t border-gray-200 pt-2 dark:border-white/10">
        <p className="mb-1 text-xs font-dana-medium text-gray-500">
          {t("admin.posRevisionPayments")}
        </p>
        {snapshot.payments.length === 0 ? (
          <p className="text-xs text-gray-400">—</p>
        ) : (
          snapshot.payments.map((payment) => (
            <div
              key={payment.id}
              className="flex justify-between gap-2 py-0.5 text-xs"
            >
              <span>{paymentMethodLabel(payment.method, t)}</span>
              <span>{formatMoney(payment.amount)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export interface PosRevisionProps {
  revision: PosOrderRevision;
  locale: LocaleCode;
  t: Translate;
  formatMoney: FormatMoney;
}

export function PosRevision({ revision, locale, t, formatMoney }: PosRevisionProps) {
  return (
    <article
      key={revision.id}
      className="rounded-2xl border border-gray-100 p-4 dark:border-white/10"
    >
      <div className="mb-3 flex flex-wrap justify-between gap-2 text-xs text-gray-500">
        <span>
          {t("admin.posRevisionDate")}:{" "}
          {new Date(revision.created_at).toLocaleString(locale)}
        </span>
        <span>
          {t("admin.posRevisionOperator")}:{" "}
          {revision.creator?.name ?? "—"}
        </span>
      </div>
      <p className="mb-3 text-sm text-zinc-700 dark:text-gray-200">
        <span className="font-dana-demibold">
          {t("admin.posRevisionReason")}:
        </span>{" "}
        {revision.reason}
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <PosRevisionSnapshot
          title={t("admin.posRevisionBefore")}
          snapshot={revision.old_values}
          t={t}
          formatMoney={formatMoney}
        />
        <PosRevisionSnapshot
          title={t("admin.posRevisionAfter")}
          snapshot={revision.new_values}
          t={t}
          formatMoney={formatMoney}
        />
      </div>
      <div className="mt-3 border-t border-gray-100 pt-3 dark:border-white/10">
        <h4 className="mb-2 text-sm font-dana-demibold text-zinc-700 dark:text-gray-200">
          {t("admin.posRevisionJournal")}
        </h4>
        {revision.journal_entries.length === 0 ? (
          <p className="text-xs text-gray-400">
            {t("admin.posRevisionNoJournal")}
          </p>
        ) : (
          <div className="space-y-2">
            {revision.journal_entries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl bg-gray-50 p-3 text-xs dark:bg-zinc-800/60"
              >
                <p className="font-dana-demibold text-zinc-700 dark:text-white">
                  {entry.entry_number} — {entry.description}
                </p>
                <div className="mt-2 space-y-1">
                  {entry.lines.map((line) => (
                    <div
                      key={line.id}
                      className="flex justify-between gap-2 text-gray-500 dark:text-gray-300"
                    >
                      <span>
                        {line.account.code} — {line.account.name}
                      </span>
                      <span className="shrink-0">
                        {t("admin.posRevisionDebit")}: {formatMoney(line.debit)}
                        {" / "}
                        {t("admin.posRevisionCredit")}: {formatMoney(line.credit)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
