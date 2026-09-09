/** تقویم شمسی با Intl (هم‌راستا با formatDateByLocale) */

import { toGregorian } from "@/lib/calendar/jalaali";
import { normalizeAmountDigits } from "@/lib/i18n/format";

const PERSIAN_INTL = "fa-IR-u-ca-persian-nu-latn";
const DAY_MS = 86400000;

const persianFormatter = new Intl.DateTimeFormat(PERSIAN_INTL, {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "UTC",
});

const persianToGregorianCache = new Map<
  string,
  { gy: number; gm: number; gd: number } | null
>();
const persianMonthLengthCache = new Map<string, number>();

export type PersianParts = { year: number; month: number; day: number };

function utcDate(gy: number, gm: number, gd: number): Date {
  return new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0));
}

function parseParts(date: Date): PersianParts {
  const parts = persianFormatter.formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number.parseInt(
      normalizeAmountDigits(
        parts.find((p) => p.type === type)?.value ?? "0"
      ),
      10
    );

  return { year: read("year"), month: read("month"), day: read("day") };
}

export function gregorianToPersian(
  gy: number,
  gm: number,
  gd: number
): PersianParts {
  return parseParts(utcDate(gy, gm, gd));
}

function searchPersianToGregorian(
  year: number,
  month: number,
  day: number
): { gy: number; gm: number; gd: number } | null {
  const approx = toGregorian(year, month, day);
  const anchor = utcDate(approx.gy, approx.gm, approx.gd);
  const anchorParts = parseParts(anchor);
  if (
    anchorParts.year === year &&
    anchorParts.month === month &&
    anchorParts.day === day
  ) {
    return { gy: approx.gy, gm: approx.gm, gd: approx.gd };
  }

  const center = anchor.getTime();
  for (let offset = -30; offset <= 30; offset += 1) {
    const d = new Date(center + offset * DAY_MS);
    const p = parseParts(d);
    if (p.year === year && p.month === month && p.day === day) {
      return {
        gy: d.getUTCFullYear(),
        gm: d.getUTCMonth() + 1,
        gd: d.getUTCDate(),
      };
    }
  }
  return null;
}

export function persianToGregorian(
  year: number,
  month: number,
  day: number
): { gy: number; gm: number; gd: number } | null {
  const key = `${year}-${month}-${day}`;
  if (persianToGregorianCache.has(key)) {
    return persianToGregorianCache.get(key) ?? null;
  }
  const result = searchPersianToGregorian(year, month, day);
  persianToGregorianCache.set(key, result);
  return result;
}

export function persianMonthLength(year: number, month: number): number {
  const cacheKey = `len:${year}-${month}`;
  const cached = persianMonthLengthCache.get(cacheKey);
  if (cached != null) return cached;

  let nextMonth = month + 1;
  let nextYear = year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  const monthStart = persianToGregorian(year, month, 1);
  const nextMonthStart = persianToGregorian(nextYear, nextMonth, 1);

  if (monthStart && nextMonthStart) {
    const startMs = utcDate(monthStart.gy, monthStart.gm, monthStart.gd).getTime();
    const nextMs = utcDate(
      nextMonthStart.gy,
      nextMonthStart.gm,
      nextMonthStart.gd
    ).getTime();
    const length = Math.round((nextMs - startMs) / DAY_MS);
    if (length >= 29 && length <= 31) {
      persianMonthLengthCache.set(cacheKey, length);
      return length;
    }
  }

  let count = 0;
  for (let d = 1; d <= 31; d += 1) {
    if (persianToGregorian(year, month, d)) count += 1;
  }
  const fallback = count || 30;
  persianMonthLengthCache.set(cacheKey, fallback);
  return fallback;
}
