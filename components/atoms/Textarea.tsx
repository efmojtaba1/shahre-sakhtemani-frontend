"use client";

import { useState, type TextareaHTMLAttributes } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useRtlTextField,
  type FieldDir,
} from "@/hooks/use-rtl-text-field";
import { handleFormFieldEnterKey } from "@/lib/form-field-focus";
import { inlineErrorInputClass } from "@/lib/i18n/inline-error-align";

interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "dir"> {
  /** اگر حذف شود، لیبل بالای فیلد رندر نمی‌شود */
  label?: string;
  dir?: FieldDir;
  error?: string;
  inlineError?: boolean;
  onErrorDismiss?: () => void;
  /** در گرید فرم — هم‌ارتفاع با فیلدهای هم‌ردیف */
  fillHeight?: boolean;
  enterAdvancesFocus?: boolean;
  /** ref بیرونی به عنصر textarea (مثلاً برای ریل اسکرول بیرونی) */
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const FIELD_CLASS =
  "w-full rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 outline-none transition-all resize-none min-h-[120px]";

/**
 * فیلد متن چندخطی — جهت متن از locale (مگر dir="ltr" صریح)
 */
export function Textarea({
  label,
  error,
  inlineError = false,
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
  enterAdvancesFocus = true,
  inputRef,
  ...props
}: TextareaProps) {
  const { dir: localeDir } = useLocale();
  const inputId = id ?? props.name;
  const [isEditing, setIsEditing] = useState(false);
  const { ref: rtlRef, dir: fieldDir, rtlClass, rtlListenerProps, wrapOnChange, wrapOnBlur } =
    useRtlTextField<HTMLTextAreaElement>(localeDir, dir, value);

  const setRefs = (el: HTMLTextAreaElement | null) => {
    rtlRef.current = el;
    if (typeof inputRef !== "undefined") inputRef.current = el;
  };
  const controlledValue = value ?? "";
  const isEmpty = !String(controlledValue).trim();
  const showInvalid = Boolean(error) && inlineError && isEmpty && !isEditing;
  const showBelowInlineError = Boolean(error) && inlineError && !isEmpty;
  const showFieldErrorState = showInvalid || showBelowInlineError;
  const effectivePlaceholder = showInvalid ? error : placeholder;
  const inlineErrorAlignClass = inlineErrorInputClass(localeDir);

  function beginEditing() {
    setIsEditing(true);
    onErrorDismiss?.();
  }

  return (
    <div
      className={`space-y-1.5 ${
        fillHeight ? "flex h-full min-h-0 flex-col" : ""
      }`}
    >
      {label ? (
        <label
          htmlFor={inputId}
          className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white"
        >
          {label}
        </label>
      ) : null}
      <textarea
        {...props}
        {...rtlListenerProps}
        ref={setRefs}
        id={inputId}
        dir={fieldDir}
        suppressHydrationWarning
        value={controlledValue}
        placeholder={effectivePlaceholder}
        aria-invalid={showFieldErrorState || undefined}
        onChange={wrapOnChange((e) => {
          beginEditing();
          onChange?.(e);
        })}
        onBlur={wrapOnBlur((e) => {
          setIsEditing(false);
          onBlur?.(e);
        })}
        onFocus={(e) => {
          beginEditing();
          onFocus?.(e);
        }}
        onInput={(e) => {
          beginEditing();
          onInput?.(e);
        }}
        onKeyDown={(e) => {
          if (enterAdvancesFocus) {
            handleFormFieldEnterKey(e);
          }
          onKeyDown?.(e);
        }}
        className={`${FIELD_CLASS} ${fieldDir === "ltr" ? "text-start" : ""} ${rtlClass} ${
          showFieldErrorState ? "border-red-500 focus:border-red-500 focus:ring-red-500/25" : ""
        } ${
          showInvalid
            ? `placeholder:text-red-500 dark:placeholder:text-red-400 ${inlineErrorAlignClass}`
            : ""
        } ${fillHeight ? "min-h-0 h-full flex-1" : ""} ${className}`}
      />
      {error && (!inlineError || showBelowInlineError) && (
        <p className="text-xs font-dana text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
