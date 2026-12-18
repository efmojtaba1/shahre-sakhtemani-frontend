"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/atoms/Icon";
import { AdminMd3DatePicker } from "@/components/molecules/admin/AdminMd3DatePicker";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatDateByLocale } from "@/lib/i18n/format";
import { handleFormFieldEnterKey } from "@/lib/form-field-focus";
import {
  buildCalendarMonthGrid,
  calendarPartsToIsoGregorian,
  calendarTodayParts,
  isoGregorianToCalendarParts,
  type CalendarParts,
} from "@/lib/i18n/locale-date-picker";

interface AdminLocaleDateFieldProps {
  label: string;
  value: string;
  onChange: (isoGregorian: string) => void;
  trailingIcon?: string;
  error?: string;
  inlineError?: boolean;
  onErrorDismiss?: () => void;
  minDate?: string;
  maxDate?: string;
  contentCenter?: boolean;
  compact?: boolean;
  /** فشرده فقط در دسکتاپ — موبایل اندازه عادی */
  desktopCompact?: boolean;
  /** فقط مقدار fa یک پله کوچک‌تر (text-base به‌جای text-xl) — ابعاد تریگر دست‌نخورده */
  compactValue?: boolean;
  /** کلاس کامل ابعاد تریگر — جایگزین min-h/padding/font پیش‌فرض (هم‌ارتفاع با فیلدهای فرم) */
  sizeClassName?: string;
  /** متن فیلد وقتی تاریخی انتخاب نشده (پیش‌فرض: «انتخاب تاریخ») */
  placeholder?: string;
  /**
   * موبایل: تقویم وسطِ فرم (عرض ویو) باز شود و لبهٔ پایینش کمی بالای
   * لیبل فیلد بنشیند — به‌جای پوشاندن خود فیلد. دسکتاپ رفتار قبلی.
   */
  centerAboveOnMobile?: boolean;
}

const FORM_EDGE_GAP = 8;
const POPOVER_LABEL_GAP = 6;
const PICKER_EST_HEIGHT = 340;
const PICKER_WIDTH = 300;

function clampParts(
  parts: CalendarParts,
  locale: Parameters<typeof isoGregorianToCalendarParts>[1],
  minDate?: string,
  maxDate?: string
): CalendarParts | null {
  const iso = calendarPartsToIsoGregorian(parts, locale);
  if (!iso) return null;
  if (minDate && iso < minDate) {
    const min = isoGregorianToCalendarParts(minDate, locale);
    if (min) return min;
  }
  if (maxDate && iso > maxDate) {
    const max = isoGregorianToCalendarParts(maxDate, locale);
    if (max) return max;
  }
  return parts;
}

export function AdminLocaleDateField({
  label,
  value,
  onChange,
  trailingIcon = "calendar",
  error,
  inlineError = false,
  onErrorDismiss,
  minDate,
  maxDate,
  contentCenter = false,
  compact = false,
  desktopCompact = false,
  compactValue = false,
  centerAboveOnMobile = false,
  sizeClassName,
  placeholder: placeholderText,
}: AdminLocaleDateFieldProps) {
  const { locale, t } = useLocale();
  const fieldId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const today = useMemo(() => calendarTodayParts(locale), [locale]);

  useEffect(() => {
    if (locale === "en") return;
    const id = requestAnimationFrame(() => {
      buildCalendarMonthGrid(today, locale);
    });
    return () => cancelAnimationFrame(id);
  }, [locale, today]);

  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  /** موقعیت تقریبی اولیه — تا اندازه‌گیری دقیق پاپ‌اور در useLayoutEffect */
  const [fallbackStyle, setFallbackStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const committed = useMemo(
    () => isoGregorianToCalendarParts(value, locale),
    [value, locale]
  );

  const [view, setView] = useState<CalendarParts>(() => committed ?? today);
  const [draft, setDraft] = useState<CalendarParts>(() => committed ?? today);

  // همگام‌سازی view/draft با مقدار ثبت‌شده وقتی پیکر بسته است — حین رندر (جایگزین useEffect)
  const [prevSyncKey, setPrevSyncKey] = useState<string | null>(null);
  const syncKey = `${committed?.year ?? "-"}|${committed?.month ?? "-"}|${committed?.day ?? "-"}|${locale}|${open ? "1" : "0"}|${today.year}|${today.month}|${today.day}`;
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (!open) {
      const base = committed ?? today;
      const iso = calendarPartsToIsoGregorian(base, locale);
      const normalized = iso
        ? isoGregorianToCalendarParts(iso, locale) ?? today
        : today;
      setView(normalized);
      setDraft(normalized);
    }
  }

  const isEmpty = !value.trim();
  const showInvalid = Boolean(error) && inlineError;
  const valueAlign = contentCenter ? "text-center" : "text-start";
  const placeholder = placeholderText ?? t("admin.flashSale.pickDate");

  const displayValue = useMemo(() => {
    if (!value.trim()) return "";
    return formatDateByLocale(value, locale);
  }, [value, locale]);

  const updatePopoverPosition = useCallback(() => {
    const trigger = triggerRef.current;
    const popover = popoverRef.current;
    if (!trigger) return;

    const rect = trigger.getBoundingClientRect();
    const boundary = trigger.closest("[data-field-menu-boundary]");
    const boundaryRect = boundary?.getBoundingClientRect();
    const boundaryBottom = boundaryRect?.bottom ?? window.innerHeight;
    const boundaryTop = boundaryRect?.top ?? 0;

    const popoverHeight = popover?.offsetHeight ?? PICKER_EST_HEIGHT;
    const width = PICKER_WIDTH;
    const triggerCenterX = rect.left + rect.width / 2;
    const triggerCenterY = rect.top + rect.height / 2;

    // حالت موبایلِ «وسط‌چین بالای لیبل»: تقویم وسط عرض ویو باز می‌شود و
    // لبهٔ پایینش کمی بالای لیبل فیلد می‌نشیند (فاصلهٔ کوچک POPOVER_LABEL_GAP).
    if (centerAboveOnMobile && window.matchMedia("(max-width: 1023px)").matches) {
      const labelRect = rootRef.current
        ?.querySelector("[data-field-label]")
        ?.getBoundingClientRect();
      const anchorTop = labelRect?.top ?? rect.top;
      const left = Math.max(
        FORM_EDGE_GAP,
        Math.min(
          (window.innerWidth - width) / 2,
          window.innerWidth - width - FORM_EDGE_GAP
        )
      );
      const top = Math.max(
        boundaryTop + FORM_EDGE_GAP,
        Math.min(
          anchorTop - POPOVER_LABEL_GAP - popoverHeight,
          boundaryBottom - popoverHeight - FORM_EDGE_GAP
        )
      );
      setPopoverStyle({ top, left, width });
      return;
    }

    let left = triggerCenterX - width / 2;
    left = Math.max(
      FORM_EDGE_GAP,
      Math.min(left, window.innerWidth - width - FORM_EDGE_GAP)
    );

    let top = triggerCenterY - popoverHeight / 2;
    const minTop = boundaryTop + FORM_EDGE_GAP;
    const maxTop = boundaryBottom - popoverHeight - FORM_EDGE_GAP;
    top = Math.max(minTop, Math.min(top, maxTop));

    setPopoverStyle({ top, left, width });
  }, [centerAboveOnMobile]);

  // بستن پاپ‌اور ← پاک‌سازی موقعیت — حین رندر (جایگزین set در useLayoutEffect)
  const [prevPickerOpen, setPrevPickerOpen] = useState(false);
  if (open !== prevPickerOpen) {
    setPrevPickerOpen(open);
    if (!open) {
      setPopoverStyle(null);
      setFallbackStyle(null);
    }
  }

  useLayoutEffect(() => {
    if (!open) return;
    // موقعیت تقریبی اولیه از rect تریگر — هم‌ارز fallback قبلی، پیش از اندازه‌گیری دقیق
    const fallbackRect = triggerRef.current?.getBoundingClientRect();
    if (fallbackRect) {
      const width = PICKER_WIDTH;
      if (centerAboveOnMobile && window.matchMedia("(max-width: 1023px)").matches) {
        const labelRect = rootRef.current
          ?.querySelector("[data-field-label]")
          ?.getBoundingClientRect();
        const anchorTop = labelRect?.top ?? fallbackRect.top;
        setFallbackStyle({
          top: Math.max(
            FORM_EDGE_GAP,
            anchorTop - POPOVER_LABEL_GAP - PICKER_EST_HEIGHT
          ),
          left: Math.max(
            FORM_EDGE_GAP,
            Math.min(
              (window.innerWidth - width) / 2,
              window.innerWidth - width - FORM_EDGE_GAP
            )
          ),
          width,
        });
      } else {
        const triggerCenterX = fallbackRect.left + fallbackRect.width / 2;
        const triggerCenterY = fallbackRect.top + fallbackRect.height / 2;
        let left = triggerCenterX - width / 2;
        left = Math.max(
          FORM_EDGE_GAP,
          Math.min(left, window.innerWidth - width - FORM_EDGE_GAP)
        );
        setFallbackStyle({
          top: triggerCenterY - PICKER_EST_HEIGHT / 2,
          left,
          width,
        });
      }
    } else {
      setFallbackStyle(null);
    }
    updatePopoverPosition();
    const raf = requestAnimationFrame(updatePopoverPosition);

    const popoverEl = popoverRef.current;
    const resizeObserver =
      popoverEl && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => updatePopoverPosition())
        : null;
    if (popoverEl && resizeObserver) {
      resizeObserver.observe(popoverEl);
    }

    window.addEventListener("scroll", updatePopoverPosition, true);
    window.addEventListener("resize", updatePopoverPosition);
    return () => {
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", updatePopoverPosition, true);
      window.removeEventListener("resize", updatePopoverPosition);
    };
  }, [open, updatePopoverPosition, view.month, view.year, centerAboveOnMobile]);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      // هدفی که در همان کلیک detach شده (تعویض نمای پیکر) قابل ردیابی نیست —
      // بستن پاپ‌اور در این حالت کلیکِ داخل را خارج‌کلیک می‌پندارد.
      if (target instanceof Element && !target.isConnected) return;
      if (rootRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(`[data-admin-date-picker="${fieldId}"]`)
      ) {
        return;
      }
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, fieldId]);

  function commitDraft(parts: CalendarParts) {
    onErrorDismiss?.();
    const clamped = clampParts(parts, locale, minDate, maxDate);
    if (!clamped) return;
    const iso = calendarPartsToIsoGregorian(clamped, locale);
    if (iso) onChange(iso);
  }

  function resolvePickerParts(): CalendarParts {
    if (!committed) return today;
    const iso = calendarPartsToIsoGregorian(committed, locale);
    if (!iso) return today;
    return isoGregorianToCalendarParts(iso, locale) ?? today;
  }

  function openPicker() {
    const initial = resolvePickerParts();
    setView(initial);
    setDraft(initial);
    setOpen(true);
  }

  function toggleOpen() {
    if (open) {
      setOpen(false);
      return;
    }
    openPicker();
  }

  /** اعداد در locale فارسی — سایز بزرگ‌تر برای خوانایی؛ compactValue خود تریگر text-base است */
  const faSizeSuffix =
    locale === "fa" ? (compact ? " text-base" : compactValue ? "" : " text-xl") : "";
  const triggerClass = sizeClassName
    ? sizeClassName
    : `${
        compact
          ? "min-h-[2rem] rounded-lg px-2.5 py-1.5 pe-8 text-xs"
          : desktopCompact
            ? "min-h-[2.75rem] rounded-xl px-4 py-2.5 pe-10 text-sm lg:min-h-[2rem] lg:rounded-lg lg:px-2.5 lg:py-1.5 lg:pe-8 lg:text-xs"
            : compactValue
              ? "min-h-[2.75rem] rounded-xl px-4 py-2.5 pe-10 text-base"
              : "min-h-[2.75rem] rounded-xl px-4 py-2.5 pe-10 text-sm"
      }${faSizeSuffix}`;

  const labelClass = compact
    ? "text-xs"
    : desktopCompact
      ? "text-sm lg:text-xs"
      : "text-sm";

  const iconWrapClass = compact
    ? "end-2"
    : desktopCompact
      ? "end-3 lg:end-2"
      : "end-3";

  const iconSizeClass = compact
    ? "h-4 w-4 shrink-0"
    : desktopCompact
      ? "h-5 w-5 shrink-0 lg:h-4 lg:w-4"
      : "h-5 w-5 shrink-0";

  const resolvedStyle = popoverStyle ?? fallbackStyle;

  const popover =
    open &&
    resolvedStyle &&
    typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            data-admin-date-picker={fieldId}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="admin-pop-light fixed z-[200]"
            style={{
              top: resolvedStyle.top,
              left: resolvedStyle.left,
              width: resolvedStyle.width,
            }}
          >
            <AdminMd3DatePicker
              locale={locale}
              draft={draft}
              onDraftChange={setDraft}
              view={view}
              onViewChange={setView}
              minDate={minDate}
              maxDate={maxDate}
              onLayoutChange={updatePopoverPosition}
              onCancel={() => setOpen(false)}
              onConfirm={(parts) => {
                commitDraft(parts);
                setOpen(false);
              }}
            />
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={compact ? "space-y-1" : "space-y-2"}>
      <span
        data-field-label
        className={`block shrink-0 text-start font-dana-medium text-zinc-700 dark:text-white ${labelClass}`}
      >
        {label}
      </span>

      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        onKeyDown={(e) => {
          if (!open) {
            handleFormFieldEnterKey(e);
          }
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative flex w-full cursor-pointer items-center border font-dana whitespace-nowrap transition-all outline-none hover:border-orange-300/50 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 ${triggerClass} ${
          contentCenter ? "justify-center" : "justify-start"
        } ${
          showInvalid
            ? "border-red-500 text-red-500"
            : isEmpty
              ? "border-gray-200 text-gray-400 dark:border-white/20 dark:text-gray-500"
              : "border-gray-200 text-zinc-700 dark:border-white/20 dark:text-white"
        } ${valueAlign} ${open ? "border-orange-300 ring-2 ring-orange-300/20" : ""}`}
      >
        {showInvalid ? (
          <span
            className={`block w-full min-w-0 truncate text-red-500 dark:text-red-400 ${valueAlign}`}
          >
            {error}
          </span>
        ) : isEmpty ? (
          <span className={`min-w-0 truncate text-gray-400 dark:text-gray-500 ${valueAlign}`}>
            {placeholder}
          </span>
        ) : (
          <span className={`min-w-0 truncate ${valueAlign}`}>{displayValue}</span>
        )}
        <span
          className={`pointer-events-none absolute inset-y-0 flex items-center text-gray-400 dark:text-gray-500 ${iconWrapClass}`}
          aria-hidden
        >
          <Icon name={trailingIcon} className={iconSizeClass} />
        </span>
      </button>

      {popover}

      {error && !inlineError && (
        <p className="text-start text-xs font-dana text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
