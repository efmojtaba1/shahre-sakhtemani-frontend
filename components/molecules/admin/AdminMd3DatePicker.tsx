"use client";

import { useLayoutEffect, useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { isRtlLocale } from "@/config/i18n";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import {
  buildCalendarMonthGrid,
  calendarMonthLength,
  calendarMonthLabel,
  calendarDaysEqual,
  calendarWeekdayLabels,
  calendarYearRange,
  formatCalendarHeadline,
  formatCalendarMonthYear,
  gregorianTodayIso,
  isCalendarDayDisabled,
  isTodayCalendarParts,
  parseCalendarPartsFields,
  parseLocalizedDigits,
  shiftCalendarMonth,
  shiftCalendarYear,
  type CalendarParts,
} from "@/lib/i18n/locale-date-picker";
import type { LocaleCode } from "@/types";

type PickerMode = "calendar" | "yearMonth" | "edit";

interface AdminMd3DatePickerProps {
  locale: LocaleCode;
  draft: CalendarParts;
  onDraftChange: (parts: CalendarParts) => void;
  view: CalendarParts;
  onViewChange: (parts: CalendarParts) => void;
  minDate?: string;
  maxDate?: string;
  onCancel: () => void;
  onConfirm: (parts: CalendarParts) => void;
  /** پس از تغییر حالت (تقویم / ورود دستی / ماه‌سال) برای تنظیم موقعیت پاپ‌اور */
  onLayoutChange?: () => void;
}

const MD3_PRIMARY =
  "bg-orange-400 text-black dark:bg-orange-300 dark:text-black";
const MD3_TODAY_RING =
  "ring-1 ring-orange-300/70 ring-inset dark:ring-orange-200/60";
const MD3_ICON_BTN =
  "flex cursor-pointer items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40";
const MD3_TEXT_BTN =
  "cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-dana-medium text-orange-400 transition-colors hover:bg-orange-300/10 dark:text-orange-300";

const EDIT_NUMERIC_INPUT_CLASS =
  "block w-full cursor-text rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-center tabular-nums text-xs font-dana text-zinc-800 dark:border-white/15 dark:bg-zinc-900/80 dark:text-white outline-none focus:border-orange-300/60 focus:ring-1 focus:ring-orange-300/25";

function PencilEditIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z"
      />
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 7.125 16.862 4.487"
      />
    </svg>
  );
}

export function AdminMd3DatePicker({
  locale,
  draft,
  onDraftChange,
  view,
  onViewChange,
  minDate,
  maxDate,
  onCancel,
  onConfirm,
  onLayoutChange,
}: AdminMd3DatePickerProps) {
  const { t } = useLocale();
  const rtl = isRtlLocale(locale);
  const todayIso = useMemo(() => gregorianTodayIso(), []);
  const [mode, setMode] = useState<PickerMode>("calendar");
  const [editError, setEditError] = useState<string | null>(null);
  const [yearField, setYearField] = useState(String(draft.year));
  const [monthField, setMonthField] = useState(String(draft.month));
  const [dayField, setDayField] = useState(String(draft.day));

  const headline = useMemo(
    () => formatCalendarHeadline(draft, locale),
    [draft, locale]
  );

  const weekdays = useMemo(() => calendarWeekdayLabels(locale), [locale]);
  const cells = useMemo(
    () => buildCalendarMonthGrid(view, locale),
    [view, locale]
  );

  const yearRange = useMemo(() => calendarYearRange(locale), [locale]);
  const months = useMemo(
    () => Array.from({ length: 12 }, (_, i) => i + 1),
    []
  );

  // ورود به حالت ویرایش/تغییر پیش‌نویس ← همگام‌سازی فیلدها — حین رندر (جایگزین useEffect)
  const [prevEditSyncKey, setPrevEditSyncKey] = useState<string | null>(null);
  const editSyncKey = `${mode}|${draft.year}|${draft.month}|${draft.day}`;
  if (editSyncKey !== prevEditSyncKey) {
    setPrevEditSyncKey(editSyncKey);
    if (mode === "edit") {
      setYearField(String(draft.year));
      setMonthField(String(draft.month));
      setDayField(String(draft.day));
      setEditError(null);
    }
  }

  useLayoutEffect(() => {
    onLayoutChange?.();
    const raf = requestAnimationFrame(() => onLayoutChange?.());
    return () => cancelAnimationFrame(raf);
  }, [mode, onLayoutChange]);

  function digit(n: number): string {
    return ensureDigitsForLocale(String(n), locale);
  }

  function selectDay(parts: CalendarParts) {
    if (isCalendarDayDisabled(parts, locale, minDate, maxDate)) return;
    onDraftChange(parts);
    onViewChange(parts);
  }

  function selectMonth(month: number) {
    const maxDay = calendarMonthLength(view.year, month, locale);
    const next = {
      year: view.year,
      month,
      day: Math.min(draft.day, maxDay),
    };
    onViewChange(next);
    onDraftChange(next);
    setMode("calendar");
  }

  function handleConfirm() {
    let toCommit = draft;
    if (mode === "edit") {
      const parsed = parseCalendarPartsFields(
        yearField,
        monthField,
        dayField,
        locale
      );
      if (!parsed) {
        setEditError(t("admin.flashSale.datePicker.invalidDate"));
        return;
      }
      if (isCalendarDayDisabled(parsed, locale, minDate, maxDate)) {
        setEditError(t("admin.flashSale.datePicker.outOfRange"));
        return;
      }
      toCommit = parsed;
      onDraftChange(parsed);
      onViewChange(parsed);
      setEditError(null);
    }
    onConfirm(toCommit);
  }

  function toggleEdit() {
    setMode((m) => (m === "edit" ? "calendar" : "edit"));
    setEditError(null);
  }

  const prevMonthIcon = rtl ? "chevron-right-mini" : "chevron-left-mini";
  const nextMonthIcon = rtl ? "chevron-left-mini" : "chevron-right-mini";
  const prevYearIcon = prevMonthIcon;
  const nextYearIcon = nextMonthIcon;

  return (
    <div
      className="admin-pop-light flex w-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white text-zinc-800 shadow-lg shadow-zinc-800/20 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100 dark:shadow-black/35"
      dir={rtl ? "rtl" : "ltr"}
      // mousedown+click داخل پیکر نباید به لیسنرهای document برسد: با تعویض نما
      // (مثلاً کلیک روی نام ماه) المانِ کلیک‌شده detach می‌شود و closestِ گارد
      // خارج‌کلیکِ والد دیگر به پاپ‌اور نمی‌رسد → پاپ‌اور به‌جای باز شدن می‌بندد.
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <header className="bg-orange-300/12 px-3.5 pb-2.5 pt-3">
        <p className="text-[0.65rem] font-dana text-zinc-500 dark:text-zinc-400">
          {t("admin.flashSale.datePicker.selectDate")}
        </p>
        <div className="mt-1 flex items-start justify-between gap-2">
          <p className="min-w-0 flex-1 text-base leading-snug font-dana-demibold text-zinc-800 dark:text-white">
            {headline || t("admin.flashSale.pickDate")}
          </p>
          <button
            type="button"
            onClick={toggleEdit}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-orange-300 transition-colors hover:bg-orange-300/15"
            aria-label={
              mode === "edit"
                ? t("admin.flashSale.datePicker.switchToCalendar")
                : t("admin.flashSale.datePicker.switchToInput")
            }
            title={
              mode === "edit"
                ? t("admin.flashSale.datePicker.switchToCalendar")
                : t("admin.flashSale.datePicker.switchToInput")
            }
          >
            <PencilEditIcon className="h-4 w-4" />
          </button>
        </div>
      </header>

      {mode === "edit" ? (
        <div className="space-y-2 px-3.5 py-2.5">
          {/* ترتیب DOM: روز، ماه، سال — در RTL روز راست‌ترین و سال چپ‌ترین (کنوانسیون فارسی) */}
          <div className="grid grid-cols-3 gap-1.5">
            <label className="space-y-1 text-center">
              <span className="block text-[0.65rem] font-dana text-zinc-500 dark:text-zinc-400">
                {t("admin.flashSale.pickDay")}
              </span>
              <div className="w-full" dir="ltr">
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  style={{ textAlign: "center" }}
                  value={ensureDigitsForLocale(dayField, locale)}
                  onChange={(e) =>
                    setDayField(parseLocalizedDigits(e.target.value))
                  }
                  className={EDIT_NUMERIC_INPUT_CLASS}
                />
              </div>
            </label>
            <label className="space-y-1 text-center">
              <span className="block text-[0.65rem] font-dana text-zinc-500 dark:text-zinc-400">
                {t("admin.flashSale.pickMonth")}
              </span>
              <div className="w-full" dir="ltr">
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  style={{ textAlign: "center" }}
                  value={ensureDigitsForLocale(monthField, locale)}
                  onChange={(e) =>
                    setMonthField(parseLocalizedDigits(e.target.value))
                  }
                  className={EDIT_NUMERIC_INPUT_CLASS}
                />
              </div>
            </label>
            <label className="space-y-1 text-center">
              <span className="block text-[0.65rem] font-dana text-zinc-500 dark:text-zinc-400">
                {t("admin.flashSale.pickYear")}
              </span>
              <div className="w-full" dir="ltr">
                <input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  style={{ textAlign: "center" }}
                  value={ensureDigitsForLocale(yearField, locale)}
                  onChange={(e) =>
                    setYearField(parseLocalizedDigits(e.target.value))
                  }
                  className={EDIT_NUMERIC_INPUT_CLASS}
                />
              </div>
            </label>
          </div>
          {editError && (
            <p className="text-xs font-dana text-red-400" role="alert">
              {editError}
            </p>
          )}
        </div>
      ) : mode === "yearMonth" ? (
        <div className="px-3 py-2">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onViewChange(shiftCalendarYear(view, -1, locale))}
                disabled={view.year <= yearRange.min}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.datePicker.prevYear")}
              >
                <Icon name={prevYearIcon} className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewChange(shiftCalendarYear(view, 1, locale))}
                disabled={view.year >= yearRange.max}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.datePicker.nextYear")}
              >
                <Icon name={nextYearIcon} className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm font-dana-demibold text-zinc-800 dark:text-white">
              {digit(view.year)}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {months.map((month) => {
              const isCurrent =
                view.month === month && draft.month === month;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => selectMonth(month)}
                  className={`cursor-pointer rounded-lg px-1.5 py-1.5 text-xs font-dana transition-colors ${
                    isCurrent
                      ? MD3_PRIMARY
                      : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/8"
                  }`}
                >
                  {calendarMonthLabel(month, locale)}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="px-3 py-1.5">
          <div className="mb-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onViewChange(shiftCalendarMonth(view, -1, locale))}
                className={`${MD3_ICON_BTN} h-7 w-7`}
                aria-label={t("admin.flashSale.prevMonth")}
              >
                <Icon name={prevMonthIcon} className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onViewChange(shiftCalendarMonth(view, 1, locale))}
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
              <span className="truncate">{formatCalendarMonthYear(view, locale)}</span>
              <Icon name="chevron-down-mini" className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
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
              const isSelected = calendarDaysEqual(cell, draft, locale);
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
                      : isSelected
                        ? `cursor-pointer ${MD3_PRIMARY} font-dana-demibold`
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
        <button type="button" onClick={handleConfirm} className={MD3_TEXT_BTN}>
          {t("admin.flashSale.datePicker.confirm")}
        </button>
      </footer>
    </div>
  );
}
