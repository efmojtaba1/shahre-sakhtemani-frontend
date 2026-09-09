import { intlLocaleForDates, ensureDigitsForLocale } from "@/lib/i18n/format";
import {
  gregorianToPersian,
  persianMonthLength,
  persianToGregorian,
} from "@/lib/calendar/persian-intl";
import {
  gregorianToHijri,
  hijriMonthLength,
  hijriMonthName,
  hijriToGregorian,
} from "@/lib/calendar/hijri";
import type { LocaleCode } from "@/types";

export type CalendarParts = { year: number; month: number; day: number };

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function gregorianTodayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${pad2(n.getMonth() + 1)}-${pad2(n.getDate())}`;
}

function partsToIsoDate(gy: number, gm: number, gd: number): string {
  return `${gy}-${pad2(gm)}-${pad2(gd)}`;
}

function parseIso(iso: string): { gy: number; gm: number; gd: number } | null {
  const trimmed = iso.trim();
  const [y, m, d] = trimmed.split("-").map(Number);
  if (!y || !m || !d) return null;
  return { gy: y, gm: m, gd: d };
}

/** ISO میلادی → اجزای تقویم نمایشی بر اساس زبان */
export function isoGregorianToCalendarParts(
  iso: string,
  locale: LocaleCode
): CalendarParts | null {
  const g = parseIso(iso);
  if (!g) return null;

  if (locale === "fa") {
    const p = gregorianToPersian(g.gy, g.gm, g.gd);
    return { year: p.year, month: p.month, day: p.day };
  }
  if (locale === "ar") {
    const h = gregorianToHijri(g.gy, g.gm, g.gd);
    return { year: h.year, month: h.month, day: h.day };
  }
  return { year: g.gy, month: g.gm, day: g.gd };
}

/** اجزای تقویم نمایشی → ISO میلادی برای API */
export function calendarPartsToIsoGregorian(
  parts: CalendarParts,
  locale: LocaleCode
): string | null {
  const { year, month, day } = parts;
  if (!year || !month || !day) return null;

  if (locale === "fa") {
    const g = persianToGregorian(year, month, day);
    if (!g) return null;
    return partsToIsoDate(g.gy, g.gm, g.gd);
  }
  if (locale === "ar") {
    const g = hijriToGregorian(year, month, day);
    if (!g) return null;
    return partsToIsoDate(g.gy, g.gm, g.gd);
  }
  return partsToIsoDate(year, month, day);
}

export function calendarTodayParts(locale: LocaleCode): CalendarParts {
  const iso = gregorianTodayIso();
  return isoGregorianToCalendarParts(iso, locale)!;
}

export function isTodayCalendarParts(
  parts: CalendarParts,
  locale: LocaleCode,
  todayIso: string = gregorianTodayIso()
): boolean {
  const iso = calendarPartsToIsoGregorian(parts, locale);
  return iso != null && iso === todayIso;
}

/** ارقام فارسی/عربی/لاتین → رشته عددی لاتین */
export function parseLocalizedDigits(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  return [...raw]
    .map((ch) => {
      const pi = persian.indexOf(ch);
      if (pi >= 0) return String(pi);
      const ai = arabic.indexOf(ch);
      if (ai >= 0) return String(ai);
      return /\d/.test(ch) ? ch : "";
    })
    .join("");
}

export function calendarMonthLength(
  year: number,
  month: number,
  locale: LocaleCode
): number {
  if (locale === "fa") return persianMonthLength(year, month);
  if (locale === "ar") return hijriMonthLength(year, month);
  return new Date(year, month, 0).getDate();
}

const JALALI_MONTHS_FA = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const GREGORIAN_MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function calendarMonthLabel(
  month: number,
  locale: LocaleCode
): string {
  if (locale === "fa") return JALALI_MONTHS_FA[month - 1] ?? String(month);
  if (locale === "ar") return hijriMonthName(month);
  return GREGORIAN_MONTHS_EN[month - 1] ?? String(month);
}

export function calendarYearRange(locale: LocaleCode): {
  min: number;
  max: number;
} {
  const today = calendarTodayParts(locale);
  return { min: today.year - 5, max: today.year + 10 };
}

/** مقایسه ISO میلادی YYYY-MM-DD */
export function compareIsoGregorian(a: string, b: string): number {
  return a.trim().localeCompare(b.trim());
}

export function calendarPartsEqual(
  a: CalendarParts,
  b: CalendarParts
): boolean {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/** مقایسه روز تقویم از طریق ISO میلادی — برای هم‌خوانی انتخاب و نمایش */
export function calendarDaysEqual(
  a: CalendarParts,
  b: CalendarParts,
  locale: LocaleCode
): boolean {
  const isoA = calendarPartsToIsoGregorian(a, locale);
  const isoB = calendarPartsToIsoGregorian(b, locale);
  return isoA != null && isoB != null && isoA === isoB;
}

function firstDayGregorian(
  year: number,
  month: number,
  locale: LocaleCode
): { gy: number; gm: number; gd: number } {
  if (locale === "fa") {
    const g = persianToGregorian(year, month, 1);
    if (!g) return { gy: 2024, gm: 3, gd: 21 };
    return g;
  }
  if (locale === "ar") {
    const g = hijriToGregorian(year, month, 1);
    if (!g) return { gy: 2024, gm: 6, gd: 1 };
    return g;
  }
  return { gy: year, gm: month, gd: 1 };
}

/** جمعه = ۰ برای fa/ar — یکشنبه = ۰ برای en */
export function calendarFirstWeekdayOffset(
  year: number,
  month: number,
  locale: LocaleCode
): number {
  const g = firstDayGregorian(year, month, locale);
  const jsDay = new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay();
  if (locale === "en") return jsDay;
  return (jsDay + 1) % 7;
}

export function calendarWeekdayLabels(locale: LocaleCode): string[] {
  if (locale === "fa") {
    return ["ش", "ی", "د", "س", "چ", "پ", "ج"];
  }
  if (locale === "ar") {
    return ["س", "ح", "ن", "ث", "ر", "خ", "ج"];
  }
  return ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
}

export function shiftCalendarMonth(
  parts: CalendarParts,
  delta: number,
  locale: LocaleCode
): CalendarParts {
  let { year, month } = parts;
  month += delta;
  while (month < 1) {
    month += 12;
    year -= 1;
  }
  while (month > 12) {
    month -= 12;
    year += 1;
  }
  const maxDay = calendarMonthLength(year, month, locale);
  return { year, month, day: Math.min(parts.day, maxDay) };
}

export type CalendarGridCell = CalendarParts | null;

export function buildCalendarMonthGrid(
  view: CalendarParts,
  locale: LocaleCode
): CalendarGridCell[] {
  const offset = calendarFirstWeekdayOffset(view.year, view.month, locale);
  const days = calendarMonthLength(view.year, view.month, locale);
  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < offset; i += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) {
    cells.push({ year: view.year, month: view.month, day });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function isCalendarDayDisabled(
  parts: CalendarParts,
  locale: LocaleCode,
  minDate?: string,
  maxDate?: string
): boolean {
  const iso = calendarPartsToIsoGregorian(parts, locale);
  if (!iso) return true;
  if (minDate && compareIsoGregorian(iso, minDate) < 0) return true;
  if (maxDate && compareIsoGregorian(iso, maxDate) > 0) return true;
  return false;
}

export function formatCalendarMonthYear(
  parts: CalendarParts,
  locale: LocaleCode
): string {
  const month = calendarMonthLabel(parts.month, locale);
  if (locale === "fa" || locale === "ar") {
    return `${month} ${parts.year}`;
  }
  return `${month} ${parts.year}`;
}

/** عنوان هدر MD3 — روز هفته + روز + ماه (مثلاً جمعه ۱۵ خرداد) */
export function formatCalendarHeadline(
  parts: CalendarParts,
  locale: LocaleCode
): string {
  const iso = calendarPartsToIsoGregorian(parts, locale);
  if (!iso) return "";
  const parsed = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return "";

  const weekday = new Intl.DateTimeFormat(intlLocaleForDates(locale), {
    weekday: "long",
  }).format(parsed);

  if (locale === "fa" || locale === "ar") {
    const day = ensureDigitsForLocale(String(parts.day), locale);
    const month = calendarMonthLabel(parts.month, locale);
    return `${weekday} ${day} ${month}`;
  }

  return new Intl.DateTimeFormat(intlLocaleForDates(locale), {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(parsed);
}

export function shiftCalendarYear(
  parts: CalendarParts,
  delta: number,
  locale: LocaleCode
): CalendarParts {
  const year = parts.year + delta;
  const maxDay = calendarMonthLength(year, parts.month, locale);
  return { year, month: parts.month, day: Math.min(parts.day, maxDay) };
}

export function parseCalendarPartsFields(
  yearRaw: string,
  monthRaw: string,
  dayRaw: string,
  locale: LocaleCode
): CalendarParts | null {
  const year = Number.parseInt(yearRaw.trim(), 10);
  const month = Number.parseInt(monthRaw.trim(), 10);
  const day = Number.parseInt(dayRaw.trim(), 10);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return null;
  }
  if (month < 1 || month > 12) return null;
  const maxDay = calendarMonthLength(year, month, locale);
  if (day < 1 || day > maxDay) return null;
  return { year, month, day };
}
