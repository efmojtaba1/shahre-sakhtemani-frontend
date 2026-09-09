import type { LocaleCode } from "@/types";

/**
 * تنظیمات چندزبانگی فرانت‌اند
 */

export const LOCALES: LocaleCode[] = ["fa", "en", "ar"];

export const DEFAULT_LOCALE: LocaleCode = "fa";

/** نگاشت locale به جهت متن */
export const LOCALE_DIRECTION: Record<LocaleCode, "rtl" | "ltr"> = {
  fa: "rtl",
  en: "ltr",
  ar: "rtl",
};

export function isRtlLocale(locale: LocaleCode): boolean {
  return LOCALE_DIRECTION[locale] === "rtl";
}

/** برچسب نمایشی زبان‌ها */
export const LOCALE_LABELS: Record<LocaleCode, string> = {
  fa: "فارسی",
  en: "English",
  ar: "العربية",
};

/** مخفف زبان در نوبار */
export const LOCALE_SHORT: Record<LocaleCode, string> = {
  fa: "Fa",
  en: "En",
  ar: "Ar",
};
