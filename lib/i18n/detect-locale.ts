import { DEFAULT_LOCALE, LOCALES } from "@/config/i18n";
import type { LocaleCode } from "@/types";
import { displayCurrencyForLocale } from "./locale-currency";

const AR_COUNTRIES = new Set([
  "SA",
  "AE",
  "KW",
  "QA",
  "BH",
  "OM",
  "YE",
  "IQ",
  "SY",
  "JO",
  "LB",
  "EG",
  "MA",
  "DZ",
  "TN",
  "LY",
  "PS",
]);

const FA_COUNTRIES = new Set(["IR", "AF"]);

const EN_COUNTRIES = new Set([
  "US",
  "GB",
  "CA",
  "AU",
  "NZ",
  "IE",
  "IN",
  "SG",
]);

/**
 * نگاشت کد زبان مرورگر به locale پشتیبانی‌شده
 */
export function localeFromLanguageTag(tag: string): LocaleCode | null {
  const normalized = tag.trim().toLowerCase().replace("_", "-");
  if (!normalized) return null;

  const primary = normalized.split("-")[0];
  if (primary === "fa") return "fa";
  if (primary === "ar") return "ar";
  if (primary === "en") return "en";

  return null;
}

/**
 * استخراج اولویت‌های Accept-Language
 */
export function parseAcceptLanguage(header: string | null): LocaleCode[] {
  if (!header) return [];

  const ranked = header
    .split(",")
    .map((part, index) => {
      const [lang, qPart] = part.trim().split(";q=");
      const q = qPart ? Number.parseFloat(qPart) : 1;
      const locale = localeFromLanguageTag(lang);
      return locale ? { locale, q: Number.isFinite(q) ? q : 1 - index * 0.01 } : null;
    })
    .filter((x): x is { locale: LocaleCode; q: number } => x !== null)
    .sort((a, b) => b.q - a.q);

  const seen = new Set<LocaleCode>();
  const result: LocaleCode[] = [];
  for (const { locale } of ranked) {
    if (!seen.has(locale)) {
      seen.add(locale);
      result.push(locale);
    }
  }
  return result;
}

/**
 * حدس locale از کد کشور (هدر CDN / hosting)
 */
export function localeFromCountry(country: string | null): LocaleCode | null {
  if (!country) return null;
  const code = country.toUpperCase();
  if (FA_COUNTRIES.has(code)) return "fa";
  if (AR_COUNTRIES.has(code)) return "ar";
  if (EN_COUNTRIES.has(code)) return "en";
  return null;
}

/**
 * تشخیص locale — کوکی اولویت دارد؛ بعد Accept-Language و IP/کشور
 */
export function detectLocale(input: {
  cookie?: string | null;
  acceptLanguage?: string | null;
  country?: string | null;
}): LocaleCode {
  if (input.cookie && LOCALES.includes(input.cookie as LocaleCode)) {
    return input.cookie as LocaleCode;
  }

  for (const locale of parseAcceptLanguage(input.acceptLanguage ?? null)) {
    return locale;
  }

  const fromCountry = localeFromCountry(input.country ?? null);
  if (fromCountry) return fromCountry;

  return DEFAULT_LOCALE;
}

/** ارز پیش‌فرض بر اساس زبان و تنظیم ادمین */
export function defaultCurrencyForLocale(
  locale: LocaleCode,
  adminDefaultCurrency = "IRR"
): string {
  return displayCurrencyForLocale(locale, adminDefaultCurrency);
}
