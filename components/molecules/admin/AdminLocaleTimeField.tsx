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
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { handleFormFieldEnterKey } from "@/lib/form-field-focus";
import type { LocaleCode } from "@/types";

interface AdminLocaleTimeFieldProps {
  label: string;
  value: string;
  onChange: (time: string) => void;
  trailingIcon?: string;
  error?: string;
  inlineError?: boolean;
  onErrorDismiss?: () => void;
  contentCenter?: boolean;
  compact?: boolean;
  /** فشرده فقط در دسکتاپ — موبایل اندازه عادی */
  desktopCompact?: boolean;
  /** فقط مقدار fa یک پله کوچک‌تر (text-base به‌جای text-xl) — ابعاد تریگر دست‌نخورده */
  compactValue?: boolean;
  /** کلاس کامل ابعاد تریگر — جایگزین min-h/padding/font پیش‌فرض (هم‌ارتفاع با فیلدهای فرم) */
  sizeClassName?: string;
  /** حداقل زمان قابل انتخاب (HH:mm) — ردیف‌های قبل از آن در پیکر غیرفعال می‌شوند */
  minTime?: string | null;
}

const FORM_EDGE_GAP = 8;
const PICKER_WIDTH = 240;
const PICKER_EST_HEIGHT = 204;
const DESKTOP_MIN_WIDTH_PX = 1024;
const DEFAULT_HOUR = "12";
const DEFAULT_MINUTE = "30";
const COLUMN_VISIBLE_ROWS = 3;
const COLUMN_ROW_HEIGHT_PX = 32;
/** حداقل فاصله بین دو پلهٔ اسکرول — چرخش یکی‌یکی، نه چندتایی */
const WHEEL_STEP_COOLDOWN_MS = 110;

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

const PICKER_ACTION_BTN =
  "flex-1 cursor-pointer rounded-lg border px-3 py-2 text-xs font-dana-medium transition-colors";
const PICKER_CANCEL_BTN = `${PICKER_ACTION_BTN} border-gray-200 text-zinc-600 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/20 dark:text-gray-300 dark:hover:text-orange-200`;
const PICKER_CONFIRM_BTN = `${PICKER_ACTION_BTN} border-orange-300/50 text-orange-400 hover:bg-orange-300/10 dark:border-orange-300/40 dark:text-orange-300`;

function parseTime(value: string): { hour: string; minute: string } | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  return {
    hour: match[1].padStart(2, "0"),
    minute: match[2],
  };
}

function resolvePickerDraft(value: string): { hour: string; minute: string } {
  return (
    parseTime(value) ?? { hour: DEFAULT_HOUR, minute: DEFAULT_MINUTE }
  );
}

function formatDisplayTime(value: string, locale: string): string {
  const parsed = parseTime(value);
  if (!parsed) return "";
  return ensureDigitsForLocale(
    `${parsed.hour}:${parsed.minute}`,
    locale as "fa" | "en" | "ar"
  );
}

/** HH:mm → دقیقهٔ از نیمه‌شب؛ ورودی نامعتبر ← null */
function toMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const parsed = parseTime(value);
  if (!parsed) return null;
  return Number(parsed.hour) * 60 + Number(parsed.minute);
}

/**
 * نزدیک‌ترین ایندکس مجاز در جهت حرکت — از روی ردیف‌های غیرفعال (مثلاً ساعت گذشته) می‌پرد
 */
function stepIndex(
  from: number,
  direction: 1 | -1,
  length: number,
  blocked?: (index: number) => boolean
): number {
  let next = from + direction;
  while (next >= 0 && next < length) {
    if (!blocked?.(next)) return next;
    next += direction;
  }
  return from;
}

/**
 * ستون چرخان ساعت/دقیقه — مثل picker های موبایل:
 * نوار انتخاب همیشه ثابت در ردیف وسط است، اسکرول موس یکی‌یکی جابه‌جا
 * می‌کند و آیتم‌ها از یک سمت وارد و از سمت دیگر خارج می‌شوند.
 */
function WheelColumn({
  columnLabel,
  items,
  index,
  onIndexChange,
  locale,
  isItemDisabled,
}: {
  columnLabel: string;
  items: string[];
  index: number;
  onIndexChange: (index: number) => void;
  locale: LocaleCode;
  /** ردیف‌های غیرقابل انتخاب (مثلاً ساعت‌های گذشته) */
  isItemDisabled?: (index: number) => boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastStepRef = useRef(0);
  const indexRef = useRef(index);
  const onChangeRef = useRef(onIndexChange);
  const disabledRef = useRef(isItemDisabled);
  const [suppressTransition, setSuppressTransition] = useState(true);

  // همگام‌سازی refها با آخرین props بعد از هر commit — جایگزین نوشتن حین رندر
  useLayoutEffect(() => {
    indexRef.current = index;
    onChangeRef.current = onIndexChange;
    disabledRef.current = isItemDisabled;
  });

  // اولین رندر بدون انیمیشن — از فریم بعد، حرکت‌ها نرم می‌شوند
  useEffect(() => {
    const raf = requestAnimationFrame(() => setSuppressTransition(false));
    return () => cancelAnimationFrame(raf);
  }, []);

  // اسکرول موس — listener غیرpassive برای preventDefault (جلوگیری از اسکرول صفحه)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      if (Math.abs(e.deltaY) < 4) return;
      const now = Date.now();
      if (now - lastStepRef.current < WHEEL_STEP_COOLDOWN_MS) return;
      lastStepRef.current = now;
      const direction = e.deltaY > 0 ? 1 : -1;
      const next = stepIndex(indexRef.current, direction, items.length, disabledRef.current);
      if (next !== indexRef.current) onChangeRef.current(next);
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [items.length]);

  // کشیدن با دست (تاچ) — مثل چرخ انتخاب موبایل: هر ارتفاع ردیف، یک استپ
  const touchStartYRef = useRef(0);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    function onTouchStart(e: TouchEvent) {
      touchStartYRef.current = e.touches[0].clientY;
    }
    function onTouchMove(e: TouchEvent) {
      // جلوگیری از اسکرول صفحه هنگام کشیدن روی ستون
      e.preventDefault();
      const deltaY = touchStartYRef.current - e.touches[0].clientY;
      const steps = Math.round(deltaY / COLUMN_ROW_HEIGHT_PX);
      if (steps === 0) return;
      touchStartYRef.current = e.touches[0].clientY;
      let next = indexRef.current;
      const direction: 1 | -1 = steps > 0 ? 1 : -1;
      for (let i = 0; i < Math.abs(steps); i += 1) {
        const stepped = stepIndex(next, direction, items.length, disabledRef.current);
        if (stepped === next) break;
        next = stepped;
      }
      if (next !== indexRef.current) onChangeRef.current(next);
    }
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [items.length]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="text-center text-xs font-dana-medium text-zinc-500 dark:text-gray-400">
        {columnLabel}
      </span>
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-lg border border-gray-100 dark:border-white/10"
        style={{ height: COLUMN_ROW_HEIGHT_PX * COLUMN_VISIBLE_ROWS, touchAction: "none" }}
      >
        {/* نوار انتخاب ثابت — همیشه دقیقاً ردیف وسط */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-1 rounded-md bg-orange-300/20"
          style={{ top: COLUMN_ROW_HEIGHT_PX, height: COLUMN_ROW_HEIGHT_PX }}
        />
        <div
          className="absolute inset-x-0 top-0"
          style={{
            transform: `translateY(${(1 - index) * COLUMN_ROW_HEIGHT_PX}px)`,
            transition: suppressTransition
              ? "none"
              : "transform 180ms ease-out",
          }}
        >
          {items.map((item, idx) => {
            const rowDisabled = Boolean(isItemDisabled?.(idx));
            return (
              <button
                key={item}
                type="button"
                disabled={rowDisabled}
                onClick={() => onIndexChange(idx)}
                style={{ height: COLUMN_ROW_HEIGHT_PX }}
                className={`flex w-full items-center justify-center px-3 text-center font-dana tabular-nums ${
                  rowDisabled
                    ? "cursor-not-allowed text-zinc-300 dark:text-zinc-600"
                    : idx === index
                      ? "cursor-pointer font-dana-demibold text-orange-400 dark:text-orange-200"
                      : "cursor-pointer text-zinc-600 dark:text-gray-300"
                }`}
              >
                {ensureDigitsForLocale(item, locale)}
              </button>
            );
          })}
        </div>
        {/* محو شدن لبه‌ها — حس چرخ موبایل */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-white to-transparent dark:from-zinc-800"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-white to-transparent dark:from-zinc-800"
        />
      </div>
    </div>
  );
}

export function AdminLocaleTimeField({
  label,
  value,
  onChange,
  error,
  inlineError = false,
  onErrorDismiss,
  trailingIcon = "calendar-clock",
  contentCenter = false,
  compact = false,
  desktopCompact = false,
  compactValue = false,
  sizeClassName,
  minTime = null,
}: AdminLocaleTimeFieldProps) {
  const { locale, t } = useLocale();
  const fieldId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const pickerDraft = resolvePickerDraft(value);
  const [draftHour, setDraftHour] = useState(pickerDraft.hour);
  const [draftMinute, setDraftMinute] = useState(pickerDraft.minute);
  const hourIndex = Math.max(0, HOURS.indexOf(draftHour));
  const minuteIndex = Math.max(0, MINUTES.indexOf(draftMinute));

  /** حداقل زمان مجاز به دقیقه — ردیف‌های ساعت/دقیقهٔ قبل از آن غیرفعال */
  const minMinutes = toMinutes(minTime);
  const isHourDisabled = (idx: number) =>
    minMinutes !== null && idx * 60 + 59 < minMinutes;
  const isMinuteDisabled = (idx: number) => {
    if (minMinutes === null) return false;
    const hourMinutes = Number(draftHour) * 60;
    return hourMinutes + idx < minMinutes;
  };

  /** پیش‌نویسِ قبل از حداقل مجاز ← نزدیک‌ترین زمان مجاز (تا ستون دقیقه خالی نشود) */
  function clampDraft(parsed: { hour: string; minute: string }) {
    if (minMinutes === null) return parsed;
    if (Number(parsed.hour) * 60 + Number(parsed.minute) >= minMinutes) return parsed;
    return {
      hour: HOURS[Math.floor(minMinutes / 60)] ?? parsed.hour,
      minute: MINUTES[minMinutes % 60] ?? parsed.minute,
    };
  }

  const showInvalid = Boolean(error && inlineError);
  const isEmpty = !value.trim();
  const valueAlign = contentCenter ? "text-center w-full" : "text-start w-full";
  const placeholder = t("admin.discountCode.timePlaceholder");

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

  const iconClass = compact
    ? "h-4 w-4 shrink-0"
    : desktopCompact
      ? "h-5 w-5 shrink-0 lg:h-4 lg:w-4"
      : "h-5 w-5 shrink-0";

  const resolvePickerWidth = useCallback((triggerWidth: number) => {
    if (typeof window === "undefined") return PICKER_WIDTH;
    return window.innerWidth >= DESKTOP_MIN_WIDTH_PX
      ? PICKER_WIDTH
      : triggerWidth;
  }, []);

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
    const width = resolvePickerWidth(rect.width);
    const triggerCenterX = rect.left + rect.width / 2;
    const triggerCenterY = rect.top + rect.height / 2;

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
  }, [resolvePickerWidth]);

  /** موقعیت تقریبی اولیه — تا اندازه‌گیری دقیق پاپ‌اور در useLayoutEffect */
  const [fallbackStyle, setFallbackStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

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
      const width = resolvePickerWidth(fallbackRect.width);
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
  }, [open, updatePopoverPosition, resolvePickerWidth]);

  // باز شدن پیکر/تغییر مقدار ← seed پیش‌نویس — حین رندر (جایگزین useLayoutEffect)
  const [prevDraftSync, setPrevDraftSync] = useState<{
    open: boolean;
    value: string;
  } | null>(null);
  if (open !== prevDraftSync?.open || value !== prevDraftSync?.value) {
    setPrevDraftSync({ open, value });
    if (open) {
      const parsed = clampDraft(resolvePickerDraft(value));
      setDraftHour(parsed.hour);
      setDraftMinute(parsed.minute);
    }
  }

  function toggleOpen() {
    setOpen((wasOpen) => {
      if (wasOpen) return false;
      const parsed = clampDraft(resolvePickerDraft(value));
      setDraftHour(parsed.hour);
      setDraftMinute(parsed.minute);
      return true;
    });
  }

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(`[data-admin-time-picker="${fieldId}"]`)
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

  const displayValue = useMemo(
    () => (isEmpty ? "" : formatDisplayTime(value, locale)),
    [isEmpty, value, locale]
  );

  const resolvedStyle = popoverStyle ?? fallbackStyle;

  function confirm() {
    onErrorDismiss?.();
    const clamped = clampDraft({ hour: draftHour, minute: draftMinute });
    onChange(`${clamped.hour}:${clamped.minute}`);
    setOpen(false);
  }

  const popover =
    open &&
    resolvedStyle &&
    typeof document !== "undefined"
      ? createPortal(
          <div
            ref={popoverRef}
            data-admin-time-picker={fieldId}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="admin-pop-light fixed z-[200] rounded-xl border border-gray-100 bg-white p-3 shadow-lg dark:border-white/10 dark:bg-zinc-800"
            style={{
              top: resolvedStyle.top,
              left: resolvedStyle.left,
              width: resolvedStyle.width,
            }}
          >
            <div dir="ltr" className="flex gap-2">
              <WheelColumn
                columnLabel={t("admin.discountCode.hourLabel")}
                items={HOURS}
                index={hourIndex}
                onIndexChange={(i) => setDraftHour(HOURS[i])}
                locale={locale}
                isItemDisabled={isHourDisabled}
              />
              <WheelColumn
                columnLabel={t("admin.discountCode.minuteLabel")}
                items={MINUTES}
                index={minuteIndex}
                onIndexChange={(i) => setDraftMinute(MINUTES[i])}
                locale={locale}
                isItemDisabled={isMinuteDisabled}
              />
            </div>
            <div className="mt-3 flex gap-2 border-t border-gray-100 pt-2 dark:border-white/10">
              <button
                type="button"
                className={PICKER_CANCEL_BTN}
                onClick={() => setOpen(false)}
              >
                {t("common.cancel")}
              </button>
              <button type="button" className={PICKER_CONFIRM_BTN} onClick={confirm}>
                {t("common.confirm")}
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className={compact ? "space-y-1" : "space-y-2"}>
      <span
        className={`block shrink-0 text-start font-dana-medium text-zinc-700 dark:text-white ${labelClass}`}
      >
        {label}
      </span>

      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        onKeyDown={(e) => {
          if (!open) handleFormFieldEnterKey(e);
        }}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`relative flex w-full cursor-pointer items-center border font-dana transition-all outline-none hover:border-orange-300/50 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 ${triggerClass} ${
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
            className={`block w-full text-red-500 dark:text-red-400 ${valueAlign}`}
          >
            {error}
          </span>
        ) : isEmpty ? (
          <span className={`text-gray-400 dark:text-gray-500 ${valueAlign}`}>
            {placeholder}
          </span>
        ) : (
          <span dir="ltr" className={valueAlign}>
            {displayValue}
          </span>
        )}
        <span
          className={`pointer-events-none absolute inset-y-0 flex items-center text-gray-400 dark:text-gray-500 ${iconWrapClass}`}
          aria-hidden
        >
          <Icon name={trailingIcon} className={iconClass} />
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
