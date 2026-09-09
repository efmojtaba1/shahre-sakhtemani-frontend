import type { LocaleCode } from "@/types";

/** واحدهای نمایشی فارسی (تومان / ریال) — از تنظیمات ادمین */
export const PERSIAN_CURRENCY_CODES = ["IRR", "IRT"] as const;

/** ارزهای حوزه خلیج فارس — از تنظیمات ادمین */
export const GULF_CURRENCY_CODES = [
  "AED",
  "SAR",
  "QAR",
  "KWD",
  "BHD",
  "OMR",
] as const;

const PERSIAN_SET = new Set<string>(PERSIAN_CURRENCY_CODES);
const GULF_SET = new Set<string>(GULF_CURRENCY_CODES);

export function isPersianCurrencyCode(code: string): boolean {
  return PERSIAN_SET.has(code);
}

export function isGulfCurrencyCode(code: string): boolean {
  return GULF_SET.has(code);
}

/**
 * ارز نمایش فروشگاه بر اساس زبان فعال و default_currency ادمین
 * - en → USD
 * - fa → IRR/IRT از ادمین (تومان/ریال)
 * - ar → ارز خلیج از ادمین؛ در غیر این صورت EUR/USD یا پیش‌فرض SAR
 */
export function displayCurrencyForLocale(
  locale: LocaleCode,
  adminDefaultCurrency: string
): string {
  const admin = adminDefaultCurrency.trim().toUpperCase() || "IRR";

  if (locale === "en") return "USD";

  if (locale === "fa") {
    if (isPersianCurrencyCode(admin)) return admin;
    return "IRR";
  }

  if (locale === "ar") {
    if (isGulfCurrencyCode(admin)) return admin;
    if (admin === "EUR" || admin === "USD") return admin;
    return "SAR";
  }

  return admin;
}
