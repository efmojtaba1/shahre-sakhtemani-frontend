/** تقویم قمری (ام‌القری) با Intl — بدون وابستگی خارجی */

import { normalizeAmountDigits } from "@/lib/i18n/format";

const HIJRI_INTL = "ar-SA-u-ca-islamic-umalqura";
const DAY_MS = 86400000;

const hijriFormatter = new Intl.DateTimeFormat(HIJRI_INTL, {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "UTC",
});

const hijriMonthNameFormatter = new Intl.DateTimeFormat(HIJRI_INTL, {
  month: "long",
  timeZone: "UTC",
});

const hijriToGregorianCache = new Map<
  string,
  { gy: number; gm: number; gd: number } | null
>();
const hijriMonthLengthCache = new Map<string, number>();

export type HijriParts = { year: number; month: number; day: number };

function utcDate(gy: number, gm: number, gd: number): Date {
  return new Date(Date.UTC(gy, gm - 1, gd, 12, 0, 0));
}

function parseParts(date: Date): HijriParts {
  const parts = hijriFormatter.formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number.parseInt(
      normalizeAmountDigits(
        parts.find((p) => p.type === type)?.value ?? "0"
      ),
      10
    );

  return { year: read("year"), month: read("month"), day: read("day") };
}

export function gregorianToHijri(gy: number, gm: number, gd: number): HijriParts {
  return parseParts(utcDate(gy, gm, gd));
}

function searchHijriToGregorian(
  year: number,
  month: number,
  day: number
): { gy: number; gm: number; gd: number } | null {
  const approxGy = Math.round(622 + (year - 1) * (354.367 / 365.25));
  const center = utcDate(approxGy, 6, 15).getTime();

  const ranges: [number, number][] = [
    [-30, 30],
    [-450, 450],
  ];

  for (const [start, end] of ranges) {
    for (let offset = start; offset <= end; offset += 1) {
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
  }
  return null;
}

export function hijriToGregorian(
  year: number,
  month: number,
  day: number
): { gy: number; gm: number; gd: number } | null {
  const key = `${year}-${month}-${day}`;
  if (hijriToGregorianCache.has(key)) {
    return hijriToGregorianCache.get(key) ?? null;
  }
  const result = searchHijriToGregorian(year, month, day);
  hijriToGregorianCache.set(key, result);
  return result;
}

export function hijriMonthLength(year: number, month: number): number {
  const cacheKey = `len:${year}-${month}`;
  const cached = hijriMonthLengthCache.get(cacheKey);
  if (cached != null) return cached;

  let nextMonth = month + 1;
  let nextYear = year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  const monthStart = hijriToGregorian(year, month, 1);
  const nextMonthStart = hijriToGregorian(nextYear, nextMonth, 1);

  if (monthStart && nextMonthStart) {
    const startMs = utcDate(monthStart.gy, monthStart.gm, monthStart.gd).getTime();
    const nextMs = utcDate(
      nextMonthStart.gy,
      nextMonthStart.gm,
      nextMonthStart.gd
    ).getTime();
    const length = Math.round((nextMs - startMs) / DAY_MS);
    if (length >= 29 && length <= 30) {
      hijriMonthLengthCache.set(cacheKey, length);
      return length;
    }
  }

  let count = 0;
  for (let d = 1; d <= 30; d += 1) {
    if (hijriToGregorian(year, month, d)) count += 1;
  }
  const fallback = count || 30;
  hijriMonthLengthCache.set(cacheKey, fallback);
  return fallback;
}

export function hijriMonthName(month: number): string {
  const anchor = hijriToGregorian(1447, month, 1);
  if (!anchor) return String(month);
  return hijriMonthNameFormatter.format(
    utcDate(anchor.gy, anchor.gm, anchor.gd)
  );
}
