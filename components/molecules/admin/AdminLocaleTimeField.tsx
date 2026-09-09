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
}

const FORM_EDGE_GAP = 8;
const PICKER_WIDTH = 240;
const PICKER_EST_HEIGHT = 204;
const DESKTOP_MIN_WIDTH_PX = 1024;
const DEFAULT_HOUR = "12";
const DEFAULT_MINUTE = "30";
const COLUMN_VISIBLE_ROWS = 3;
const COLUMN_ROW_HEIGHT_PX = 32;
const COLUMN_PADDING_Y_PX = 6;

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

function scrollColumnToSelected(
  container: HTMLDivElement | null,
  selected: string,
  items: string[]
) {
  if (!container) return;
  const index = items.indexOf(selected);
  if (index < 0) return;
  const itemTop = COLUMN_PADDING_Y_PX + index * COLUMN_ROW_HEIGHT_PX;
  const scrollTop =
    itemTop - (container.clientHeight - COLUMN_ROW_HEIGHT_PX) / 2;
  container.scrollTop = Math.max(0, scrollTop);
}

function formatDisplayTime(value: string, locale: string): string {
  const parsed = parseTime(value);
  if (!parsed) return "";
  return ensureDigitsForLocale(
    `${parsed.hour}:${parsed.minute}`,
    locale as "fa" | "en" | "ar"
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
}: AdminLocaleTimeFieldProps) {
  const { locale, t } = useLocale();
  const fieldId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const hourListRef = useRef<HTMLDivElement>(null);
  const minuteListRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const pickerDraft = resolvePickerDraft(value);
  const [draftHour, setDraftHour] = useState(pickerDraft.hour);
  const [draftMinute, setDraftMinute] = useState(pickerDraft.minute);

  const showInvalid = Boolean(error && inlineError);
  const isEmpty = !value.trim();
  const valueAlign = contentCenter ? "text-center w-full" : "text-start w-full";
  const placeholder = t("admin.discountCode.timePlaceholder");

  const triggerClass = compact
    ? "min-h-[2rem] rounded-lg px-2.5 py-1.5 pe-8 text-xs"
    : desktopCompact
      ? "min-h-[2.75rem] rounded-xl px-4 py-2.5 pe-10 text-sm lg:min-h-[2rem] lg:rounded-lg lg:px-2.5 lg:py-1.5 lg:pe-8 lg:text-xs"
      : "min-h-[2.75rem] rounded-xl px-4 py-2.5 pe-10 text-sm";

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

  useLayoutEffect(() => {
    if (!open) {
      setPopoverStyle(null);
      return;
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
  }, [open, updatePopoverPosition]);

  useLayoutEffect(() => {
    if (!open) return;
    const parsed = resolvePickerDraft(value);
    setDraftHour(parsed.hour);
    setDraftMinute(parsed.minute);
    const raf = requestAnimationFrame(() => {
      scrollColumnToSelected(hourListRef.current, parsed.hour, HOURS);
      scrollColumnToSelected(minuteListRef.current, parsed.minute, MINUTES);
    });
    return () => cancelAnimationFrame(raf);
  }, [open, value]);

  function toggleOpen() {
    setOpen((wasOpen) => {
      if (wasOpen) return false;
      const parsed = resolvePickerDraft(value);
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

  const fallbackStyle = useMemo(() => {
    if (!open || typeof window === "undefined") return null;
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const width = resolvePickerWidth(rect.width);
    const triggerCenterX = rect.left + rect.width / 2;
    const triggerCenterY = rect.top + rect.height / 2;
    let left = triggerCenterX - width / 2;
    left = Math.max(
      FORM_EDGE_GAP,
      Math.min(left, window.innerWidth - width - FORM_EDGE_GAP)
    );
    const top = triggerCenterY - PICKER_EST_HEIGHT / 2;
    return { top, left, width };
  }, [open, resolvePickerWidth]);

  const resolvedStyle = popoverStyle ?? fallbackStyle;

  function confirm() {
    onErrorDismiss?.();
    onChange(`${draftHour}:${draftMinute}`);
    setOpen(false);
  }

  function renderColumn(
    columnLabel: string,
    items: string[],
    selected: string,
    onSelect: (item: string) => void,
    listRef: React.RefObject<HTMLDivElement | null>
  ) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-center text-xs font-dana-medium text-zinc-500 dark:text-gray-400">
          {columnLabel}
        </span>
        <div
          ref={listRef}
          className="dropdown-scroll min-h-0 overflow-y-auto rounded-lg border border-gray-100 py-1.5 dark:border-white/10"
          style={{
            height: `calc(${COLUMN_PADDING_Y_PX * 2}px + ${COLUMN_ROW_HEIGHT_PX * COLUMN_VISIBLE_ROWS}px)`,
          }}
        >
          {items.map((item) => {
            const isSelected = item === selected;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onSelect(item)}
                style={{ height: COLUMN_ROW_HEIGHT_PX }}
                className={`flex w-full shrink-0 cursor-pointer items-center justify-center px-3 text-center font-dana tabular-nums transition-colors ${
                  isSelected
                    ? "bg-orange-300/20 text-orange-300 dark:text-orange-200"
                    : "text-zinc-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-zinc-700"
                }`}
              >
                {ensureDigitsForLocale(item, locale)}
              </button>
            );
          })}
        </div>
      </div>
    );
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
            className="fixed z-[200] rounded-xl border border-gray-100 bg-white p-3 shadow-lg dark:border-white/10 dark:bg-zinc-800"
            style={{
              top: resolvedStyle.top,
              left: resolvedStyle.left,
              width: resolvedStyle.width,
            }}
          >
            <div dir="ltr" className="flex gap-2">
              {renderColumn(
                t("admin.discountCode.hourLabel"),
                HOURS,
                draftHour,
                setDraftHour,
                hourListRef
              )}
              {renderColumn(
                t("admin.discountCode.minuteLabel"),
                MINUTES,
                draftMinute,
                setDraftMinute,
                minuteListRef
              )}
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
