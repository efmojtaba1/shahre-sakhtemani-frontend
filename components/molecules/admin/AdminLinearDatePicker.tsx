"use client";

import { useMemo } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { isRtlLocale } from "@/config/i18n";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import {
  buildCalendarMonthGrid,
  calendarPartsEqual,
  calendarTodayParts,
  calendarWeekdayLabels,
  formatCalendarMonthYear,
  isCalendarDayDisabled,
  shiftCalendarMonth,
  type CalendarParts,
} from "@/lib/i18n/locale-date-picker";
import type { LocaleCode } from "@/types";

interface AdminLinearDatePickerProps {
  view: CalendarParts;
  selected: CalendarParts | null;
  onViewChange: (view: CalendarParts) => void;
  onSelect: (parts: CalendarParts) => void;
  locale: LocaleCode;
  minDate?: string;
  maxDate?: string;
  compact?: boolean;
  /** حالت پاپ‌اور — فشرده‌ترین چیدمان */
  popover?: boolean;
}

export function AdminLinearDatePicker({
  view,
  selected,
  onViewChange,
  onSelect,
  locale,
  minDate,
  maxDate,
  compact = false,
  popover = false,
}: AdminLinearDatePickerProps) {
  const { t } = useLocale();
  const today = useMemo(() => calendarTodayParts(locale), [locale]);
  const weekdays = useMemo(() => calendarWeekdayLabels(locale), [locale]);
  const cells = useMemo(
    () => buildCalendarMonthGrid(view, locale),
    [view, locale]
  );
  const rtl = isRtlLocale(locale);
  const tight = popover || compact;

  function digit(n: number): string {
    return ensureDigitsForLocale(String(n), locale);
  }

  function goMonth(delta: number) {
    onViewChange(shiftCalendarMonth(view, delta, locale));
  }

  const navBtn = popover
    ? "flex h-6 w-6 shrink-0 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-orange-300/15 hover:text-orange-400"
    : compact
      ? "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-orange-300/15 hover:text-orange-400"
      : "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-orange-300/15 hover:text-orange-400";

  const dayCell = popover
    ? "relative flex h-[1.35rem] w-full items-center justify-center rounded text-[0.62rem] leading-none font-dana transition-all"
    : compact
      ? "relative flex aspect-square min-h-[1.55rem] max-h-7 items-center justify-center rounded-md text-[0.7rem] font-dana transition-all"
      : "relative flex aspect-square min-h-[2rem] items-center justify-center rounded-lg text-sm font-dana transition-all";

  const emptyCell = popover
    ? "h-[1.35rem] bg-transparent"
    : compact
      ? "min-h-[1.55rem] max-h-7 bg-transparent"
      : "aspect-square min-h-[2rem] bg-transparent";

  return (
    <div className="overflow-hidden bg-white dark:bg-zinc-800" dir={rtl ? "rtl" : "ltr"}>
      <div
        className={`flex items-center justify-between gap-0.5 border-b border-gray-100 dark:border-white/10 ${
          popover ? "px-1 py-0.5" : tight ? "px-1 py-1" : "px-2 py-2"
        }`}
      >
        <button
          type="button"
          onClick={() => goMonth(-1)}
          className={navBtn}
          aria-label={t("admin.flashSale.prevMonth")}
        >
          <Icon
            name="chevron-left-mini"
            className={popover ? "h-3.5 w-3.5" : compact ? "h-4 w-4" : "h-5 w-5"}
          />
        </button>
        <p
          className={`min-w-0 flex-1 truncate text-center font-dana-demibold text-zinc-700 dark:text-white ${
            popover ? "text-[0.65rem]" : tight ? "text-xs" : "text-sm"
          }`}
        >
          {formatCalendarMonthYear(view, locale)}
        </p>
        <button
          type="button"
          onClick={() => goMonth(1)}
          className={navBtn}
          aria-label={t("admin.flashSale.nextMonth")}
        >
          <Icon
            name="chevron-right-mini"
            className={popover ? "h-3.5 w-3.5" : compact ? "h-4 w-4" : "h-5 w-5"}
          />
        </button>
      </div>

      <div
        className={`grid grid-cols-7 gap-px bg-gray-100 dark:bg-white/5 ${
          popover ? "p-px" : tight ? "p-0.5" : "p-1"
        }`}
      >
        {weekdays.map((label) => (
          <div
            key={label}
            className={`text-center font-dana-medium text-gray-400 dark:text-gray-500 ${
              popover
                ? "py-px text-[0.5rem] leading-none"
                : tight
                  ? "py-0.5 text-[0.58rem] leading-none"
                  : "py-1.5 text-[0.65rem] uppercase tracking-wide"
            }`}
          >
            {label}
          </div>
        ))}
        {cells.map((cell, index) => {
          if (!cell) {
            return (
              <div key={`empty-${index}`} className={emptyCell} aria-hidden />
            );
          }

          const isSelected =
            selected != null && calendarPartsEqual(cell, selected);
          const isToday = calendarPartsEqual(cell, today);
          const disabled = isCalendarDayDisabled(
            cell,
            locale,
            minDate,
            maxDate
          );

          return (
            <button
              key={`${cell.year}-${cell.month}-${cell.day}`}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(cell)}
              className={`${dayCell} ${
                disabled
                  ? "cursor-not-allowed text-gray-300 dark:text-zinc-600"
                  : isSelected
                    ? "bg-orange-400 font-dana-demibold text-white"
                    : isToday
                      ? "bg-orange-300/15 font-dana-medium text-orange-400 ring-1 ring-orange-300/40"
                      : "text-zinc-700 hover:bg-orange-300/10 hover:text-orange-400 dark:text-zinc-200"
              }`}
            >
              {digit(cell.day)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
