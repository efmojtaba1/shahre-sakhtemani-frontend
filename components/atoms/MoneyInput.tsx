"use client";

import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { Input } from "@/components/atoms/Input";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  formatAmountInputValue,
  parseAmountInput,
} from "@/lib/i18n/format";
import type { FieldDir } from "@/hooks/use-rtl-text-field";

/** بدون فلش افزایش/کاهش مرورگر (ورودی متنی مبلغ) */
const MONEY_INPUT_CLASS =
  "[appearance:textfield] [-moz-appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-inner-spin-button]:hidden [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-outer-spin-button]:hidden";

export interface MoneyInputProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "dir" | "type" | "value" | "onChange" | "inputMode"
  > {
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  dir?: FieldDir;
  /** وقتی مقدار ۰ است فیلد خالی نمایش داده شود */
  emptyWhenZero?: boolean;
  error?: string;
  inlineError?: boolean;
  inlineErrorOverlay?: boolean;
  inlineErrorFading?: boolean;
  onErrorDismiss?: () => void;
  /** وقتی false باشد، برچسب واحد (مثلاً تومان) کنار فیلد نمایش داده نمی‌شود */
  showUnitAdornment?: boolean;
  /** placeholder کوتاه‌تر فقط در ویو موبایل */
  placeholderMobile?: string;
  contentCenter?: boolean;
  labelAlign?: "start" | "center" | "end";
  fillHeight?: boolean;
  inputClassName?: string;
  /** مخفی کردن لیبل (ارتفاع آن حذف می‌شود) — برای ردیف‌های تکراری در جدول */
  hideLabel?: boolean;
  /** بدون text-xl ارقام fa — هم‌سایز بقیهٔ فیلدهای فرم (فرم‌های فشرده) */
  compact?: boolean;
}

function useLgDown() {
  const [lgDown, setLgDown] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const sync = () => setLgDown(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return lgDown;
}

/**
 * ورودی مبلغ — نمایش با جداکننده هزارگان بر اساس locale
 */
export function MoneyInput({
  value,
  onChange,
  emptyWhenZero = true,
  dir = "ltr",
  className = "",
  placeholder,
  placeholderMobile,
  showUnitAdornment = true,
  inputClassName = "",
  contentCenter = false,
  labelAlign = "start",
  fillHeight = false,
  compact = false,
  ...props
}: MoneyInputProps) {
  const { locale, t } = useLocale();
  const { unitLabel, unitVars } = useCurrency();
  const lgDown = useLgDown();
  const displayValue = formatAmountInputValue(value, locale, emptyWhenZero);
  const showLeadingUnit =
    showUnitAdornment && (locale === "fa" || locale === "ar");
  const mergedClassName = `${MONEY_INPUT_CLASS} ${className}`.trim();

  return (
    <Input
      {...props}
      dir={dir}
      contentCenter={contentCenter}
      labelAlign={labelAlign}
      fillHeight={fillHeight}
      leadingAdornment={showLeadingUnit ? unitLabel : undefined}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      placeholder={
        lgDown && placeholderMobile
          ? placeholderMobile
          : placeholder ?? t("common.moneyPlaceholder", unitVars)
      }
      inputClassName={`${
        locale === "fa" && !compact ? " text-xl" : ""
      } ${inputClassName}`}
      className={mergedClassName}
      value={displayValue}
      onChange={(e) => onChange(parseAmountInput(e.target.value))}
    />
  );
}
