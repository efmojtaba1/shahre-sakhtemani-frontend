"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { AdminPosTerminalSettings } from "@/components/molecules/admin/AdminPosTerminalSettings";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import {
  DROPDOWN_ITEM_CLASS,
  DROPDOWN_ITEM_SELECTED_CLASS,
  DROPDOWN_MENU_BASE_CLASS,
} from "@/lib/dropdown-menu-styles";
import { formatAmountInputValue } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import type { PosPaymentMethod } from "@/types/pos";
import { applyNumericDigitDisplay, parseUnitPrice } from "./pos-format";
import { PAYMENT_METHODS, type PaymentRow } from "./pos-types";

export interface PosPaymentsEditorProps {
  amountDrafts: Record<string, string>;
  addPaymentRow: () => void;
  editReason: string;
  editReasonSuggestionsOpen: boolean;
  hasCardToCardPayment: boolean;
  hideReference?: boolean;
  /** روش‌های پرداخت قابل انتخاب (پیش‌فرض: روش‌های صندوق فروش) */
  methods?: { value: PosPaymentMethod; labelKey: string }[];
  /**
   * ستون‌های اضافی کنار هر ردیف پرداخت (مثل «بدهی قبلی» و «تاریخ سررسید» فاکتور خرید):
   * سربرگ در ردیف عنوان‌ها و سلول فقط در ردیف اول رندر می‌شود.
   */
  extraColumns?: {
    header: ReactNode;
    cell: ReactNode;
    separator?: boolean;
    /** محتوای هر ردیف (مثلاً تاریخ سررسید مخصوص همان ردیف)؛ در صورت نبود، سلول فقط در ردیف اول رندر می‌شود */
    perRow?: (row: PaymentRow, idx: number) => ReactNode;
  }[];
  /** ستون‌های بعد از دکمهٔ افزودن/حذف ردیف (مثل «بدهی قبلی» بعد از جداکننده) */
  trailingColumns?: { header: ReactNode; cell: ReactNode; separator?: boolean }[];
  /** ستون «نوع خرید» به‌عنوان اولین ستون هر ردیف (فاکتور خرید: نقدی/اعتباری هر ردیف) */
  saleTypeColumn?: { header: ReactNode; cell: (row: PaymentRow, idx: number) => ReactNode };
  /** روش‌های پرداخت هر ردیف بر اساس نوع خرید همان ردیف */
  methodsForRow?: (row: PaymentRow) => { value: PosPaymentMethod; labelKey: string }[];
  /** لیبل ستون مبلغ (پیش‌فرض: مبلغ پرداختی) */
  amountLabel?: string;
  /** واحد پول کنار لیبل مبلغ نمایش داده نشود */
  hideAmountUnit?: boolean;
  /** آیکون تنظیمات کارتخوان نمایش داده نشود (فاکتور خرید: کارت روی دستگاه تامین‌کننده) */
  hideTerminalSettings?: boolean;
  isEditing: boolean;
  isMobileViewport: boolean;
  locale: LocaleCode;
  paymentMethodDropdownIndex: number | null;
  paymentRows: PaymentRow[];
  removePaymentRow: (idx: number) => void;
  setAmountDraft: (key: string, value: string | undefined) => void;
  setEditReason: Dispatch<SetStateAction<string>>;
  setEditReasonSuggestionsOpen: Dispatch<SetStateAction<boolean>>;
  setPaymentMethodDropdownIndex: Dispatch<SetStateAction<number | null>>;
  showPaymentReference: boolean;
  t: (key: string) => string;
  unitLabel: string;
  updatePaymentRow: (idx: number, patch: Partial<PaymentRow>) => void;
}

export function PosPaymentsEditor({
  amountDrafts,
  addPaymentRow,
  editReason,
  editReasonSuggestionsOpen,
  hasCardToCardPayment,
  isEditing,
  isMobileViewport,
  locale,
  paymentMethodDropdownIndex,
  paymentRows,
  removePaymentRow,
  setAmountDraft,
  setEditReason,
  setEditReasonSuggestionsOpen,
  setPaymentMethodDropdownIndex,
  showPaymentReference,
  t,
  unitLabel,
  updatePaymentRow,
  hideReference = false,
  methods = PAYMENT_METHODS,
  extraColumns,
  trailingColumns,
  amountLabel,
  hideAmountUnit = false,
  hideTerminalSettings = false,
  saleTypeColumn,
  methodsForRow,
}: PosPaymentsEditorProps) {
  const effectiveShowReference = showPaymentReference && !hideReference;
  // ستون‌های اضافی (مثلا بدهی قبلی و سررسید) با عرض ثابت ۸rem به گرید هر ردیف اضافه می‌شوند.
  // کلاس‌ها رشته ثابت‌اند چون Tailwind کلاس ساخته‌شده در زمان اجرا را نمی‌بیند.
  const extraCount = extraColumns?.length ?? 0;
  const trailingCount = trailingColumns?.length ?? 0;
  // کلاس‌ها رشته ثابت‌اند چون Tailwind کلاس ساخته‌شده در زمان اجرا را نمی‌بیند.
  // کلاس‌ها رشته ثابت‌اند (Tailwind کلاس ساخته‌شده در زمان اجرا را نمی‌بیند) و از md به بالا
  // همه ستون‌ها به‌جز دکمهٔ ۳۴px کشسان‌اند تا در هر عرض مانیتوری فیلدها کامل دیده شوند.
  const GRID_CLASSES: Record<string, string> = {
    "0-0-0": "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_34px]",
    "0-1-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px]",
    "0-2-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[1.3fr_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px]",
    "0-0-1":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)]",
    "0-1-1":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)]",
    "0-2-1":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)]",
    "1-0-0": "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_minmax(0,1fr)_34px]",
    "1-1-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px]",
    "1-2-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px]",
    "1-0-1":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)]",
    "1-1-1":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)]",
    "1-2-1":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)] md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px_minmax(0,1fr)]",
  };
  // همان گریدها با یک ستون اضافه برای «نوع خرید» در ابتدای هر ردیف (کلاس ثابت = CSS واقعی Tailwind)
  const LEADING_GRID_CLASSES: Record<string, string> = {
    "0-0-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[5.5rem_8rem_8rem_34px]",
    "0-1-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[5.5rem_1.4fr_minmax(0,1.06fr)_1.2fr_34px]",
    "0-2-0":
      "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[4.5rem_1.85fr_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_34px]",
  };
  const gridKey = `${effectiveShowReference ? 1 : 0}-${extraCount}-${trailingCount}`;
  const leadingGridClass = saleTypeColumn ? LEADING_GRID_CLASSES[gridKey] : undefined;
  const rowGridClass =
    (leadingGridClass ?? GRID_CLASSES[gridKey]) ?? GRID_CLASSES["0-0-0"];
  const methodsFor = (row: PaymentRow) => (methodsForRow ? methodsForRow(row) : methods);
    return (
    <div className="relative min-w-0 md:pe-px">
      {/* خط پیوسته بین ستون نوع خرید و بقیه ستون‌ها (به‌جای بردر بریده‌بریدهٔ هر ردیف) */}
      {saleTypeColumn && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-[5.5rem] hidden w-px bg-gray-100 dark:bg-white/10 md:block"
        />
      )}
      <div
        className={`mb-1 grid items-end gap-1.5 ${isEditing
            ? hasCardToCardPayment
              ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.2fr)_34px] md:grid-cols-[9rem_8rem_minmax(0,0.9fr)_minmax(0,1.3fr)_34px]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_34px] md:grid-cols-[8rem_8rem_minmax(0,1fr)_34px]"
            : rowGridClass}`}
      >
        {leadingGridClass && (
          <span className="text-sm font-dana-medium text-zinc-700 dark:text-white max-md:col-span-full md:pe-2">
            {saleTypeColumn?.header}
          </span>
        )}
        <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          روش پرداخت
        </span>
        <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          {amountLabel ?? t("admin.posPaymentAmount")}
          {hideAmountUnit ? null : ` (${unitLabel})`}
        </span>
        {isEditing && hasCardToCardPayment && (
          <span className="whitespace-nowrap text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.posPaymentReference")}
          </span>
        )}
        {isEditing && (
          <span className="whitespace-nowrap text-sm font-dana-medium text-zinc-700 dark:text-white">
            {t("admin.posEditReason")}
          </span>
        )}
        {!isEditing && effectiveShowReference && (
          <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
            {paymentRows[0]?.method === "card_to_card"
              ? t("admin.posPaymentReferenceTracking")
              : t("admin.posPaymentDescription")}
          </span>
        )}
        {(extraColumns ?? []).map((column, i) => (
          <span
            key={i}
            className={`whitespace-nowrap text-sm font-dana-medium text-zinc-700 dark:text-white ${
              column.separator ? "md:border-s md:border-gray-100 md:ps-2 dark:md:border-white/10" : ""
            }`}
          >
            {column.header}
          </span>
        ))}
        {/* تنظیمات کارتخوان — ستون آخر قبل از دکمه افزودن؛ فقط وقتی روش کارتخوان انتخاب شده */}
        {hideTerminalSettings ? (
          <span />
        ) : paymentRows.some((row) => row.method === "pos") ? (
          <AdminPosTerminalSettings />
        ) : (
          <span />
        )}
        {(trailingColumns ?? []).map((column, i) => (
          <span
            key={i}
            className={`whitespace-nowrap text-sm font-dana-medium text-zinc-700 dark:text-white ${
              column.separator ? "md:border-s md:border-gray-100 md:ps-3 dark:md:border-white/10" : ""
            }`}
          >
            {column.header}
          </span>
        ))}
      </div>
      <div className={`scrollbar-ghost flex flex-col gap-1.5 ${paymentRows.length > 2 ? "max-h-[9.5rem] overflow-y-auto pe-1" : "overflow-visible"}`}>
        {paymentRows.map((row, idx) => (
          <div
            key={idx}
            className={`grid items-start gap-1.5 ${isEditing
                ? "grid-cols-[minmax(0,1fr)_minmax(0,1fr)_34px] md:grid-cols-[8rem_8rem_34px]"
                : rowGridClass}`}
          >
            {leadingGridClass && (
              <div className="min-w-0 max-md:col-span-full md:pe-2">
                {saleTypeColumn?.cell(row, idx)}
              </div>
            )}
            <div className="min-w-0">
              {isEditing ? (
                <div className="relative">
                  <button
                    type="button"
                    aria-label={t("admin.posPayments")}
                    aria-haspopup="listbox"
                    aria-expanded={paymentMethodDropdownIndex === idx}
                    onClick={() =>
                      setPaymentMethodDropdownIndex((openIndex) =>
                        openIndex === idx ? null : idx
                      )
                    }
                    className="flex h-[34px] w-full cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-white px-3 text-start text-sm text-zinc-700 max-lg:h-[42px] max-lg:text-lg dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  >
                    <span className="truncate">{t(methodsFor(row).find((method) => method.value === row.method)?.labelKey ?? methodsFor(row)[0].labelKey)}</span>
                    <Icon
                      name="chevron-down"
                      className={`ms-1 h-4 w-4 shrink-0 transition-transform ${paymentMethodDropdownIndex === idx ? "rotate-180" : ""}`}
                    />
                  </button>
                  {paymentMethodDropdownIndex === idx && (
                    <div
                      role="listbox"
                      className={`absolute inset-x-0 top-full z-[70] mt-1 max-h-56 ${DROPDOWN_MENU_BASE_CLASS} lg:bottom-full lg:top-auto lg:mb-1 lg:mt-0`}
                    >
                      {methodsFor(row).map((method) => (
                        <button
                          key={method.value}
                          type="button"
                          role="option"
                          aria-selected={row.method === method.value}
                          onClick={() => {
                            updatePaymentRow(idx, {
                              method: method.value,
                              reference:
                                method.value !== "card_to_card"
                                  ? ""
                                  : row.reference,
                            });
                            setPaymentMethodDropdownIndex(null);
                          }}
                          className={`flex w-full items-center text-start ${
                            row.method === method.value
                              ? DROPDOWN_ITEM_SELECTED_CLASS
                              : DROPDOWN_ITEM_CLASS
                          }`}
                        >
                          {t(method.labelKey)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <SelectMenu
                  value={row.method}
                  onChange={(method) =>
                    updatePaymentRow(idx, { method: method as PosPaymentMethod })
                  }
                  ariaLabel={t("admin.posPayments")}
                  // بخش جمع بندی پایین فرم است؛ لیست رو به بالا باز شود تا از کادر پایین نزند
                  placement="top"
                  className="h-[34px] w-full rounded-xl border border-gray-200 bg-white px-2 text-sm text-zinc-700 max-lg:h-[42px] max-lg:text-lg dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                  options={methodsFor(row).map((m) => ({
                    value: m.value,
                    label: t(m.labelKey),
                  }))}
                />
              )}
            </div>
            <div className="relative min-w-0">
              <Input
                label={t("admin.posPaymentAmount")}
                hideLabel
                contentCenter={isMobileViewport}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={amountDrafts[`pay:${idx}`] ?? formatAmountInputValue(row.amount, locale, true)}
                inputClassName="h-[34px] py-1.5 text-lg max-lg:h-[42px] max-lg:text-lg max-lg:text-center"
                onChange={(e) => {
                  const display = applyNumericDigitDisplay(e.currentTarget, locale, true);
                  setAmountDraft(`pay:${idx}`, display);
                  updatePaymentRow(idx, { amount: parseUnitPrice(display) });
                }}
                onBlur={() => setAmountDraft(`pay:${idx}`, undefined)}
              />
            </div>
            {((isEditing && row.method === "card_to_card") ||
              (!isEditing && effectiveShowReference)) && (
              <div className="min-w-0">
                <Input
                  label={!isEditing && row.method !== "card_to_card" ? t("admin.posPaymentDescription") : t("admin.posPaymentReference")}
                  aria-label={!isEditing && row.method !== "card_to_card" ? t("admin.posPaymentDescription") : t("admin.posPaymentReference")}
                  hideLabel
                  value={row.reference}
                  maxLength={100}
                  inputClassName={`h-[34px] py-1.5 max-lg:text-xs ${row.method === "card_to_card" ? "text-center" : ""}`}
                  onChange={(e) => updatePaymentRow(idx, { reference: e.target.value })}
                />
              </div>
            )}
            {isEditing &&
              hasCardToCardPayment &&
              row.method !== "card_to_card" && <div aria-hidden="true" />}
            {isEditing && idx === 0 && (
              <div className="relative min-w-0">
                <Input
                  id="pos-edit-reason-input"
                  label={t("admin.posEditReason")}
                  aria-label={t("admin.posEditReason")}
                  hideLabel
                  value={editReason}
                  autoComplete="off"
                  maxLength={500}
                  placeholder={t(
                    row.method === "card_to_card"
                      ? "admin.posEditReasonCardToCardPlaceholder"
                      : "admin.posEditReasonPlaceholder"
                  )}
                  trailingSlot={
                    <button
                      type="button"
                      aria-label={t("admin.posEditReason")}
                      aria-expanded={editReasonSuggestionsOpen}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setEditReasonSuggestionsOpen((open) => !open);
                        document.getElementById("pos-edit-reason-input")?.focus();
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                    >
                      <Icon
                        name="chevron-down"
                        className={`h-4 w-4 transition-transform ${editReasonSuggestionsOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  }
                  inputClassName="h-[34px] py-1.5 max-lg:text-xs"
                  onFocus={() => setEditReasonSuggestionsOpen(true)}
                  onBlur={() => window.setTimeout(() => setEditReasonSuggestionsOpen(false), 120)}
                  onChange={(event) => {
                    setEditReason(event.target.value);
                    setEditReasonSuggestionsOpen(true);
                  }}
                />
                {editReasonSuggestionsOpen && (
                  <div className="scrollbar-ghost absolute inset-x-0 top-full z-[70] mt-1 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-zinc-900 lg:bottom-full lg:top-auto lg:mb-1 lg:mt-0">
                    {[
                      t("admin.posEditReasonQuantity"),
                      t("admin.posEditReasonPrice"),
                      t("admin.posEditReasonDiscount"),
                      t("admin.posEditReasonCustomer"),
                      t("admin.posEditReasonPayment"),
                      t("admin.posEditReasonOther"),
                    ]
                      .filter((reason) => !editReason.trim() || reason.toLocaleLowerCase().includes(editReason.trim().toLocaleLowerCase()))
                      .map((reason) => (
                        <button
                          key={reason}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            setEditReason(reason);
                            setEditReasonSuggestionsOpen(false);
                            document.getElementById("pos-edit-reason-input")?.blur();
                          }}
                          className="flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-start font-dana-medium text-sm text-zinc-800 transition hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
                        >
                          {reason}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}
            {isEditing && hasCardToCardPayment && idx !== 0 && (
              <div aria-hidden="true" />
            )}
            {isEditing && !hasCardToCardPayment && idx !== 0 && (
              <div aria-hidden="true" />
            )}
            {(extraColumns ?? []).map((column, i) => (
              <div
                key={i}
                className={`min-w-0 ${column.separator ? "md:border-s md:border-gray-100 md:ps-2 dark:md:border-white/10" : ""}`}
              >
                {column.perRow ? column.perRow(row, idx) : idx === 0 ? column.cell : null}
              </div>
            ))}
            {idx === 0 ? (
              <button
                type="button"
                onClick={addPaymentRow}
                aria-label={t("admin.posAddPaymentRow")}
                title={t("admin.posAddPaymentRow")}
                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border border-gray-200 text-zinc-500 transition hover:border-orange-300/50 hover:text-orange-500 max-lg:h-[42px] dark:border-white/15 dark:text-gray-400 dark:hover:text-orange-300"
              >
                <Icon name="plus" className="h-5 w-5 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => removePaymentRow(idx)}
                className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-red-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                aria-label={t("admin.posRemove")}
                title={t("admin.posRemove")}
              >
                <Icon name="trash" className="h-4 w-4" />
              </button>
            )}
            {(trailingColumns ?? []).map((column, i) => (
              <div
                key={i}
                className={`min-w-0 ${column.separator ? "md:border-s md:border-gray-100 md:ps-3 dark:md:border-white/10" : ""}`}
              >
                {idx === 0 ? column.cell : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
    );
}
