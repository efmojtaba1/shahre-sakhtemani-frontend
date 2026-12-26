"use client";

import {
  useLayoutEffect,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useRtlTextField,
  type FieldDir,
} from "@/hooks/use-rtl-text-field";
import { QUANTITY_INPUT_SPINNER_CLASS } from "@/lib/admin-quantity-input-styles";
import { handleFormFieldEnterKey } from "@/lib/form-field-focus";
import { inlineErrorInputClass } from "@/lib/i18n/inline-error-align";

type InputVariant = "boxed" | "linear";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "dir"> {
  label: ReactNode;
  variant?: InputVariant;
  dir?: FieldDir;
  error?: string;
  /** خطا به‌جای placeholder؛ با فوکوس یا تایپ برای ورود مقدار، ظاهر عادی برمی‌گردد */
  inlineError?: boolean;
  /** خطا در وسط فیلد (حتی با مقدار پر) — تا فوکوس یا تایپ */
  inlineErrorOverlay?: boolean;
  /** محو شدن متن خطای overlay */
  inlineErrorFading?: boolean;
  onErrorDismiss?: () => void;
  /** در گرید فرم ادمین — هم‌ارتفاع با فیلدهای هم‌ردیف */
  fillHeight?: boolean;
  /** آیکون داخل فیلد (سمت پایان در ltr) — از SVG sprite */
  trailingIcon?: string;
  /** کنترل تعاملی داخل فیلد — مثلاً دکمه ویرایش */
  trailingSlot?: ReactNode;
  /** محل قرارگیری trailingSlot نسبت به فیلد — right: سمت راست فیزیکی */
  trailingSlotPosition?: "start" | "end" | "right";
  /** فاصله افقی trailingSlot از لبه فیلد — tight نصف حالت پیشفرض */
  trailingSlotInset?: "default" | "tight";
  /** کلاس اضافه روی input */
  inputClassName?: string;
  /** تراز برچسب — start در RTL راست‌چین */
  labelAlign?: "start" | "center" | "end";
  /** مقدار و پیام خطا وسط‌چین */
  contentCenter?: boolean;
  /** فقط پیام خطا وسط‌چین — مقدار ورودی تراز عادی (مثلاً LTR از چپ) */
  errorCenter?: boolean;
  /** رنگ پیام overlay داخل فیلد */
  feedbackVariant?: "error" | "success";
  /** پیشوند داخل فیلد — مثلاً واحد پول در فیلد مبلغ */
  leadingAdornment?: ReactNode;
  /** نگه‌داشتن خطای overlay هنگام تایپ — اعتبارسنجی لحظه‌ای */
  keepInlineErrorWhileEditing?: boolean;
  /** اسپینر افزایش/کاهش تعداد — بدون پس‌زمینه */
  quantitySpinners?: boolean;
  /** نمایش اعداد هم‌اندازهٔ سایر فیلدهای فرم */
  compactNumbers?: boolean;
  /** Enter به فیلد بعدی برود (Tab بومی مرورگر) */
  enterAdvancesFocus?: boolean;
  /** مخفی کردن لیبل (ارتفاع آن حذف می‌شود) — برای ردیف‌های تکراری در جدول */
  hideLabel?: boolean;
  /** ستاره قرمز کنار لیبل — برای فیلدهای اجباری */
  requiredMark?: boolean;
}

const FIELD_BOXED_CLASS =
  "w-full rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 outline-none transition-all";

const FIELD_BOXED_ADORNED_WRAP_CLASS =
  "flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white dark:border-white/20 dark:bg-zinc-800 focus-within:border-orange-300 focus-within:ring-2 focus-within:ring-orange-300/20 transition-all";

const FIELD_BOXED_ADORNED_INPUT_CLASS =
  "min-w-0 flex-1 border-0 bg-transparent px-0 py-2.5 text-sm font-dana text-zinc-700 outline-none placeholder:text-gray-400 focus:ring-0 dark:bg-transparent dark:text-white";

/** ring روی wrapper — autofill با box-shadow روی input، ring را از بین می‌برد */
const FIELD_LINEAR_INPUT_CLASS =
  "auth-input-linear w-full rounded-xl border-0 bg-transparent px-3 py-2 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 outline-none";

const FIELD_LINEAR_WRAP_CLASS =
  "rounded-xl ring-1 ring-gray-200 transition-[box-shadow] focus-within:ring-2 focus-within:ring-orange-300/40 dark:ring-white/15";

const FIELD_LINEAR_WRAP_ERROR_CLASS =
  "rounded-xl ring-1 ring-red-500 focus-within:ring-2 focus-within:ring-red-500/30";

/** فاصلهٔ افقی trailingSlot از لبهٔ فیلد بر اساس محل قرارگیری و حالت فشرده */
const TRAILING_SLOT_INSET_CLASS = {
  default: { start: "start-3", end: "end-3", right: "right-3" },
  tight: { start: "start-1.5", end: "end-1.5", right: "right-1.5" },
} as const;

/**
 * فیلد ورودی با برچسب — جهت متن از locale (مگر dir="ltr" صریح)
 */
export function Input({
  label,
  variant = "boxed",
  error,
  inlineError = false,
  inlineErrorOverlay = false,
  inlineErrorFading = false,
  onErrorDismiss,
  className = "",
  id,
  dir,
  onChange,
  onBlur,
  onFocus,
  onInput,
  onKeyDown,
  value,
  placeholder,
  fillHeight = false,
  trailingIcon,
  trailingSlot,
  trailingSlotPosition = "end",
  trailingSlotInset = "default",
  inputClassName = "",
  labelAlign = "start",
  contentCenter = false,
  errorCenter = false,
  feedbackVariant = "error",
  leadingAdornment,
  keepInlineErrorWhileEditing = false,
  quantitySpinners = false,
  compactNumbers = false,
  enterAdvancesFocus = true,
  hideLabel = false,
  requiredMark = false,
  ...props
}: InputProps) {
  const { dir: localeDir, locale } = useLocale();
  const isNumericInput =
    props.type === "number" ||
    props.inputMode === "numeric" ||
    props.inputMode === "decimal";
  const centerContent = contentCenter || isNumericInput;
  const centerErrors = centerContent || errorCenter;
  /** اعداد در locale فارسی — سایز بزرگ‌تر برای خوانایی (فقط فیلدهای عددی) */
  const numericSizeClass =
    locale === "fa" && props.type === "number" && !compactNumbers
      ? " text-xl"
      : "";
  const inlineErrorAlignClass = centerErrors
    ? "inline-error-center"
    : inlineErrorInputClass(localeDir);
  const inputId = id ?? props.name;
  const [isEditing, setIsEditing] = useState(false);
  const { ref, dir: fieldDir, rtlClass, rtlListenerProps, wrapOnChange, wrapOnBlur } =
    useRtlTextField<HTMLInputElement>(
      localeDir,
      isNumericInput ? "ltr" : dir,
      value
    );
  const controlledValue = value ?? "";
  const isEmpty = !String(controlledValue).trim();
  const hasEmptyInlineError =
    Boolean(error) && inlineError && isEmpty && !isEditing;
  const showInvalid = hasEmptyInlineError;
  /** فیلد پر — خطای اعتبارسنجی زیر ورودی (حتی با فوکوس فعال) */
  const showBelowInlineError = Boolean(error) && inlineError && !isEmpty;
  /** فیلد ltr در locale راست‌چین — overlay جایگزین placeholder (مگر وسط‌چین) */
  const showLtrInlineErrorOverlay =
    showInvalid && localeDir === "rtl" && dir === "ltr" && !centerErrors;
  const showInlineErrorPlaceholder = showInvalid && !showLtrInlineErrorOverlay;
  const showOverlayError =
    Boolean(error) &&
    inlineErrorOverlay &&
    (!isEditing || keepInlineErrorWhileEditing);
  const showCenteredErrorOverlay =
    showLtrInlineErrorOverlay || showOverlayError;
  const showFieldErrorState =
    showInvalid || showOverlayError || showBelowInlineError;
  const effectivePlaceholder = showInlineErrorPlaceholder
    ? error
    : showCenteredErrorOverlay
      ? ""
      : placeholder;
  const fieldAlignClass = centerContent
    ? `${fieldDir === "ltr" ? "ltr-field" : "rtl-field"} field-text-center`
    : rtlClass;
  const centeredErrorOverlayClass = centerErrors
    ? "justify-center text-center"
    : localeDir === "rtl"
      ? "justify-end text-end"
      : "justify-start text-start";
  const useAdornmentLayout = Boolean(leadingAdornment) && variant === "boxed";
  const fieldBaseClass = useAdornmentLayout
    ? FIELD_BOXED_ADORNED_INPUT_CLASS
    : variant === "linear"
      ? FIELD_LINEAR_INPUT_CLASS
      : FIELD_BOXED_CLASS;
  const adornedWrapClass = useAdornmentLayout
    ? `${FIELD_BOXED_ADORNED_WRAP_CLASS} px-4 ${
        showFieldErrorState
          ? "border-red-500 focus-within:border-red-500 focus-within:ring-red-500/25"
          : ""
      }`
    : "";
  const linearWrapClass =
    variant === "linear"
      ? showFieldErrorState
        ? FIELD_LINEAR_WRAP_ERROR_CLASS
        : FIELD_LINEAR_WRAP_CLASS
      : "";

  function beginEditing() {
    setIsEditing(true);
    onErrorDismiss?.();
  }

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !centerContent) return;
    el.style.textAlign = "center";
  }, [centerContent, controlledValue, fieldDir, ref]);

  const rootSpacing = variant === "linear" ? "space-y-1" : "space-y-1.5";

  return (
    <div
      className={`${hideLabel ? "" : rootSpacing} ${
        fillHeight ? "flex h-full min-h-0 flex-col" : ""
      }`}
    >
      {!hideLabel && (
        <label
          htmlFor={inputId}
          className={`block shrink-0 font-dana-medium text-zinc-700 dark:text-white ${
            variant === "linear" ? "text-xs" : "text-sm"
          } ${
            labelAlign === "center"
              ? "text-center"
              : labelAlign === "end"
                ? "text-end"
                : "text-start"
          }`}
        >
          {label}
          {requiredMark && <span className="text-red-500 me-1">*</span>}
        </label>
      )}
      <div
        className={`relative ${useAdornmentLayout ? adornedWrapClass : linearWrapClass} ${
          fillHeight ? "flex min-h-0 flex-1 flex-col" : ""
        }`}
      >
        {useAdornmentLayout ? (
          <span className="shrink-0 text-sm font-dana text-gray-500 dark:text-gray-400">
            {leadingAdornment}
          </span>
        ) : null}
        <input
          {...props}
          {...rtlListenerProps}
          ref={ref}
          id={inputId}
          dir={fieldDir}
          suppressHydrationWarning
          value={controlledValue}
          placeholder={effectivePlaceholder}
          aria-invalid={showFieldErrorState || undefined}
          className={`${fieldBaseClass} ${fieldAlignClass} ${numericSizeClass} ${
            showFieldErrorState
              ? variant === "linear" || useAdornmentLayout
                ? ""
                : "border-red-500 focus:border-red-500 focus:ring-red-500/25"
              : ""
          } ${
            showInlineErrorPlaceholder
              ? `placeholder:text-red-500 dark:placeholder:text-red-400 ${inlineErrorAlignClass}`
              : ""
          } ${
            showOverlayError
              ? "text-transparent caret-zinc-700 dark:caret-white"
              : ""
          } ${
            trailingSlot
              ? trailingSlotPosition === "start"
                ? "ps-10"
                : trailingSlotPosition === "right"
                  ? "pr-10"
                  : "pe-10"
              : ""
          } ${trailingIcon ? "pe-10" : ""} ${
            trailingIcon && props.type === "date"
              ? "[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-y-0 [&::-webkit-calendar-picker-indicator]:end-0 [&::-webkit-calendar-picker-indicator]:w-10 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
              : ""
          } ${fillHeight ? "min-h-[2.75rem] h-full" : ""} ${
            quantitySpinners ? QUANTITY_INPUT_SPINNER_CLASS : ""
          } ${inputClassName} ${className}`}
        onChange={wrapOnChange((e) => {
          beginEditing();
          onChange?.(e);
        })}
        onInput={(e) => {
          beginEditing();
          onInput?.(e);
        }}
        onFocus={(e) => {
          beginEditing();
          onFocus?.(e);
        }}
        onBlur={wrapOnBlur((e) => {
          setIsEditing(false);
          onBlur?.(e);
        })}
        onKeyDown={(e) => {
          if (enterAdvancesFocus) {
            handleFormFieldEnterKey(e);
          }
          onKeyDown?.(e);
        }}
        />
        {trailingSlot ? (
          <div
            className={`absolute inset-y-0 z-[2] flex items-center ${
              TRAILING_SLOT_INSET_CLASS[trailingSlotInset][trailingSlotPosition]
            }`}
          >
            {trailingSlot}
          </div>
        ) : null}
        {trailingIcon && (
          <span
            className="pointer-events-none absolute inset-y-0 end-3 z-[2] flex items-center text-gray-400 dark:text-gray-500"
            aria-hidden
          >
            <Icon name={trailingIcon} className="h-5 w-5 shrink-0" />
          </span>
        )}
        {showCenteredErrorOverlay && (
          <span
            dir={centerContent ? localeDir : localeDir === "rtl" ? "rtl" : "ltr"}
            className={`pointer-events-none absolute inset-0 z-[1] flex w-full items-center px-4 text-sm font-dana transition-opacity duration-500 ${centeredErrorOverlayClass} ${inlineErrorFading ? "opacity-0" : "opacity-100"} ${
              feedbackVariant === "success"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-500 dark:text-red-400"
            }`}
            role="alert"
          >
            {error}
          </span>
        )}
      </div>
      {error &&
        (!inlineError || showBelowInlineError) &&
        !inlineErrorOverlay && (
          <p
            className={`text-xs font-dana text-red-600 dark:text-red-400 ${
              centerErrors ? "text-center" : ""
            }`}
            role="alert"
          >
            {error}
          </p>
        )}
    </div>
  );
}
