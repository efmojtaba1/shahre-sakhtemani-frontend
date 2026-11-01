"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { isRtlLocale } from "@/config/i18n";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import {
  buildCalendarMonthGrid,
  calendarMonthLabel,
  calendarMonthLength,
  calendarTodayParts,
  calendarWeekdayLabels,
  calendarYearRange,
  compareIsoGregorian,
  formatCalendarHeadline,
  formatCalendarMonthYear,
  gregorianTodayIso,
  isCalendarDayDisabled,
  isTodayCalendarParts,
  shiftCalendarMonth,
  shiftCalendarYear,
  calendarPartsToIsoGregorian,
  type CalendarParts,
} from "@/lib/i18n/locale-date-picker";
import type { LocaleCode } from "@/types";

const MD3_PRIMARY =
  "bg-orange-400 text-black dark:bg-orange-300 dark:text-black";
const MD3_TODAY_RING =
  "ring-1 ring-orange-300/70 ring-inset dark:ring-orange-200/60";
const MD3_ICON_BTN =
  "flex cursor-pointer items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40";
const MD3_TEXT_BTN =
  "cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-dana-medium text-orange-400 transition-colors hover:bg-orange-300/10 dark:text-orange-300";
/** روزهای میانی بازه — پس‌زمینهٔ نارنجی ملایم */
const RANGE_CELL_CLASS = "bg-orange-300/15 text-orange-200";

interface AdminMd3DateRangePickerProps {
  locale: LocaleCode;
  /** راهنمای بالای تقویم — مثلاً «تاریخ شروع و پایان را انتخاب کنید» */
  promptLabel: string;
  /** اعمال بازه — تاریخ‌ها ISO میلادی هستند */
  onApply: (fromIso: string, toIso: string) => void;
  onClear: () => void;
  onCancel: () => void;
  minDate?: string;
  maxDate?: string;
}

/**
 * تقویم بازه‌ای — همان تقویم فارسی MD3 با انتخاب تاریخ شروع و پایان:
 * کلیک اول شروع، کلیک دوم پایان (اگر قبل از شروع باشد شروع جدید می‌شود)
 * و همهٔ روزهای بین دو تاریخ با پس‌زمینهٔ نارنجی ملایم انتخاب می‌شوند.
 */
export function AdminMd3DateRangePicker({
  locale,
  promptLabel,
  onApply,
  onClear,
  onCancel,
  minDate,
  maxDate,
}: AdminMd3DateRangePickerProps) {
  const { t } = useLocale();
  const rtl = isRtlLocale(locale);
  const todayIso = useMemo(() => gregorianTodayIso(), []);
  const today = useMemo(() => calendarTodayParts(locale), [locale]);

  const [start, setStart] = useState<CalendarParts | null>(null);
  const [end, setEnd] = useState<CalendarParts | null>(null);
  const [view, setView] = useState<CalendarParts>(() => today);
  const [mode, setMode] = useState<"calendar" | "yearMonth">("calendar");

  const weekdays = useMemo(() => calendarWeekdayLabels(locale), [locale]);

  const cells = useMemo(
    () => buildCalendarMonthGrid(view, locale),
    [view, locale]
  );

  const yearRange = useMemo(() => calendarYearRange(locale), [locale]);
  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  const startIso = start ? calendarPartsToIsoGregorian(start, locale) : null;
  const endIso = end ? calendarPartsToIsoGregorian(end, locale) : null;

  const startHeadline = start ? formatCalendarHeadline(start, locale) : "";
  const endHeadline = end ? formatCalendarHeadline(end, locale) : "";
  const rangeHeadline =
    start && end
      ? t("admin.invoiceDateRangeSummary", {
          from: startHeadline,
          to: endHeadline,
        })
      : startHeadline;

  function digit(n: number): string {
    return ensureDigitsForLocale(String(n), locale);
  }

  function selectDay(parts: CalendarParts) {
    if (isCalendarDayDisabled(parts, locale, minDate, maxDate)) return;
    // کلیک اول: شروع — کلیک دوم: پایان (یا شروع جدید اگر قبل از شروع باشد)
    if (!start || (start && end)) {
      setStart(parts);
      setEnd(null);
      setView(parts);
      return;
    }
    const dayIso = calendarPartsToIsoGregorian(parts, locale);
    if (startIso && dayIso && dayIso < startIso) {
      setStart(parts);
      setView(parts);
      return;
    }
    setEnd(parts);
  }

  function selectMonth(month: number) {
    const maxDay = calendarMonthLength(view.year, month, locale);
    setView({ year: view.year, month, day: Math.min(view.day, maxDay) });
    setMode("calendar");
  }

  function handleApply() {
    if (!startIso || !endIso) return;
    const [from, to] =
      compareIsoGregorian(startIso, endIso) <= 0
        ? [startIso, endIso]
        : [endIso, startIso];
    onApply(from, to);
  }

  const prevMonthIcon = rtl ? "chevron-right-mini" : "chevron-left-mini";
  const nextMonthIcon = rtl ? "chevron-left-mini" : "chevron-right-mini";

  return (
    <div
      className="admin-pop-light flex w-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white text-zinc-800 shadow-lg shadow-zinc-800/20 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-black/35"
      dir={rtl ? "rtl" : "ltr"}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <header className="bg-orange-300/12 px-3.5 pb-2.5 pt-3">
        <p className="text-[0.65rem] font-dana text-zinc-500 dark:text-zinc-400">{promptLabel}</p>
        <p className="mt-1 min-w-0 text-base leading-snug font-dana-demibold text-zinc-800 dark:text-white">
          {rangeHeadline || "\u00A0"}
        </p>
      </header>

      {mode === "yearMonth" ? (
        <div className="px-3 py-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setView(shiftCalendarYear(view, -1, locale))}
                disabled={view.year <= yearRange.min}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.datePicker.prevYear")}
              >
                <Icon name={prevMonthIcon} className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setView(shiftCalendarYear(view, 1, locale))}
                disabled={view.year >= yearRange.max}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.datePicker.nextYear")}
              >
                <Icon name={nextMonthIcon} className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm font-dana-demibold text-zinc-800 dark:text-white">
              {digit(view.year)}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {months.map((month) => (
              <button
                key={month}
                type="button"
                onClick={() => selectMonth(month)}
                className={`cursor-pointer rounded-lg px-1.5 py-1.5 text-xs font-dana transition-colors ${
                  view.month === month
                    ? MD3_PRIMARY
                    : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/8"
                }`}
              >
                {calendarMonthLabel(month, locale)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="px-3 py-1.5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setView(shiftCalendarMonth(view, -1, locale))}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.prevMonth")}
              >
                <Icon name={prevMonthIcon} className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setView(shiftCalendarMonth(view, 1, locale))}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.nextMonth")}
              >
                <Icon name={nextMonthIcon} className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setMode("yearMonth")}
              className="inline-flex min-w-0 cursor-pointer items-center gap-0.5 rounded-md px-1.5 py-0.5 text-xs font-dana-demibold text-zinc-800 hover:bg-zinc-100 dark:text-white dark:hover:bg-white/5"
            >
              <span className="truncate">
                {formatCalendarMonthYear(view, locale)}
              </span>
              <Icon
                name="chevron-down-mini"
                className="h-3.5 w-3.5 shrink-0 text-zinc-400"
              />
            </button>
          </div>

          <div className="grid grid-cols-7">
            {weekdays.map((label) => (
              <div
                key={label}
                className="py-0.5 text-center text-[0.65rem] font-dana-medium text-zinc-500"
              >
                {label}
              </div>
            ))}
            {cells.map((cell, index) => {
              if (!cell) {
                return <div key={`e-${index}`} className="h-8" aria-hidden />;
              }
              const cellIso = calendarPartsToIsoGregorian(cell, locale);
              const isStart = Boolean(cellIso && cellIso === startIso);
              const isEnd = Boolean(cellIso && cellIso === endIso);
              const inRange = Boolean(
                cellIso &&
                  startIso &&
                  endIso &&
                  cellIso > startIso &&
                  cellIso < endIso
              );
              const isToday = isTodayCalendarParts(cell, locale, todayIso);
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
                  onClick={() => selectDay(cell)}
                  className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-xs font-dana transition-all ${
                    disabled
                      ? "cursor-not-allowed text-zinc-300 dark:text-zinc-600"
                      : isStart || isEnd
                        ? `cursor-pointer ${MD3_PRIMARY} font-dana-demibold`
                        : inRange
                          ? `cursor-pointer ${RANGE_CELL_CLASS}`
                          : isToday
                            ? `cursor-pointer ${MD3_TODAY_RING} text-orange-300`
                            : "cursor-pointer text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/8"
                  }`}
                >
                  {digit(cell.day)}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <footer className="flex items-center justify-end gap-0.5 px-2 pb-2 pt-0.5">
        <button type="button" onClick={onCancel} className={MD3_TEXT_BTN}>
          {t("admin.flashSale.datePicker.cancel")}
        </button>
        {start && (
          <button type="button" onClick={onClear} className={MD3_TEXT_BTN}>
            {t("admin.invoiceDateClear")}
          </button>
        )}
        <button
          type="button"
          onClick={handleApply}
          disabled={!startIso || !endIso}
          className={`${MD3_TEXT_BTN} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {t("admin.invoiceDateApply")}
        </button>
      </footer>
    </div>
  );
}
