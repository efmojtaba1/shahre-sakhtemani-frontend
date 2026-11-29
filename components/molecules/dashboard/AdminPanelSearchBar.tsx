"use client";

import { useRef, type ReactNode, type RefObject } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";
import { useRtlTextField } from "@/hooks/use-rtl-text-field";

/** ring بیرونی با overflow والد بریده می‌شد — هاله فوکوس با inset داخل همان قاب */
const SEARCH_SHELL_CLASS =
  "flex h-12 w-full items-stretch overflow-hidden rounded-2xl border border-gray-200/80 bg-white/95 shadow-sm shadow-black/5 transition focus-within:border-orange-300/60 focus-within:shadow-[inset_0_0_0_2px_rgba(251,146,60,0.32)] dark:border-white/10 dark:bg-zinc-800/95 dark:focus-within:border-orange-300/50 dark:focus-within:shadow-[inset_0_0_0_2px_rgba(251,191,36,0.26)]";

interface AdminPanelSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** پلیس‌هولدر کوتاه‌تر برای ویو موبایل */
  placeholderMobile?: string;
  /** دکمه‌ها یا فیلترها — سمت راست نوار (inline-end در RTL) */
  trailing?: ReactNode;
  /** آیکون یا دکمه داخل فیلد جستجو، سمت چپ (inline-start در RTL) — قبل از آیکون جستجو */
  leading?: ReactNode;
  /** دکمه داخل فیلد، کنار جداکنندهٔ بخش trailing (inline-end) */
  endAction?: ReactNode;
  /** کلاس اضافه روی input جستجو */
  inputClassName?: string;
  /** محل آیکون جستجو: start (پیش‌فرض، سمت راست در RTL) یا end (سمت چپ در RTL) */
  iconPosition?: "start" | "end";
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  /** ریف بیرونی روی input جستجو — برای فوکوس برنامه‌ای (مثلاً POS بعد از انتخاب مشتری) */
  inputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * نوار جستجوی پنل ادمین (لیست‌ها و جداول)
 */
export function AdminPanelSearchBar({
  value,
  onChange,
  placeholder,
  placeholderMobile,
  trailing,
  leading,
  endAction,
  inputClassName = "",
  iconPosition = "start",
  onKeyDown,
  inputRef,
}: AdminPanelSearchBarProps) {
  const iconAtEnd = iconPosition === "end";
  const { t, dir: localeDir } = useLocale();
  const isMobileView = useIsMobileView();

  // کروم بعد از تایپ و پاک‌کردن متن، جهت پایهٔ فیلد را به ltr می‌چرخاند: پلیس‌هولدر
  // چپ‌چین و «…» به ابتدای متن می‌پرد و کرسر سمت چپ می‌ایستد. CSS
  // (direction: rtl !important) جلوی این رفتار را نمی‌گیرد چون dir پایه در
  // مرورگر تغییر می‌کند؛ هوک مشترک پروژه با ست‌کردن صریح dir/value همراه با
  // مقدار، جهت را در همان رندر هم‌گام می‌کند (همان راه‌حل فرم‌های دیگر).
  const innerRef = useRef<HTMLInputElement | null>(null);
  const {
    ref: rtlRef,
    dir: fieldDir,
    rtlClass,
    rtlListenerProps,
    wrapOnChange,
    wrapOnBlur,
    wrapOnFocus,
  } = useRtlTextField<HTMLInputElement>(localeDir, undefined, value);

  const assignRef = (el: HTMLInputElement | null) => {
    rtlRef.current = el;
    innerRef.current = el;
    if (inputRef) inputRef.current = el;
  };

  return (
    <div className={SEARCH_SHELL_CLASS}>
      <div className="relative flex min-w-0 flex-1 items-center">
        {leading ? (
          <span className="absolute inset-y-0 start-3 z-10 flex items-center">{leading}</span>
        ) : null}
        {endAction ? (
          <span className="absolute inset-y-0 end-2 z-10 flex items-center">{endAction}</span>
        ) : null}
        <span
          className={`pointer-events-none absolute inset-y-0 flex items-center text-gray-400 dark:text-gray-300 ${
            iconAtEnd ? "end-4" : leading ? "start-10" : "start-4"
          }`}
        >
          <svg
            className="h-5 w-5"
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
        </span>
        <input
          {...rtlListenerProps}
          ref={assignRef}
          type="text"
          autoComplete="off"
          dir={fieldDir}
          value={value}
          onChange={wrapOnChange((e) => onChange(e.target.value))}
          onBlur={wrapOnBlur()}
          onFocus={wrapOnFocus()}
          onKeyDown={onKeyDown}
          placeholder={
            isMobileView && placeholderMobile
              ? placeholderMobile
              : placeholder ?? t("common.search")
          }
          aria-label={t("common.search")}
          className={`h-full w-full border-0 bg-transparent ${iconAtEnd ? "ps-3 pe-12" : `${leading ? "ps-14" : "ps-12"} ${endAction ? "pe-12" : "pe-3"}`} text-sm font-dana text-zinc-700 outline-none transition placeholder:text-gray-400 focus:ring-0 dark:text-white dark:placeholder:text-gray-400 ${localeDir === "rtl" ? `admin-search-rtl ${rtlClass}` : "ltr-field text-left placeholder:text-left"} ${inputClassName}`.trim()}
        />
      </div>
      {trailing ? (
        <div className="flex shrink-0 items-center gap-1.5 border-s border-gray-200/80 px-2 dark:border-white/10">
          {trailing}
        </div>
      ) : null}
    </div>
  );
}
