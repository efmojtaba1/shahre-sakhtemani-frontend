import type { LocaleCode, TranslationFields } from "@/types";

/**
 * انتخاب ترجمه داینامیک از آرایه translations بک‌اند
 * الگوی product_translations، category_translations و ...
 */
export function getTranslated<T extends TranslationFields>(
  translations: T[] | undefined,
  locale: LocaleCode,
  fallbackLocale: LocaleCode = "fa"
): T | undefined {
  if (!translations?.length) return undefined;

  return (
    translations.find((t) => t.locale === locale) ??
    translations.find((t) => t.locale === fallbackLocale) ??
    translations[0]
  );
}

/**
 * دریافت فیلد ترجمه‌شده با fallback
 */
export function getTranslatedField(
  translations: TranslationFields[] | undefined,
  locale: LocaleCode,
  field: keyof Pick<
    TranslationFields,
    "name" | "slug" | "description" | "meta_title" | "meta_description"
  >,
  fallback = ""
): string {
  const tr = getTranslated(translations, locale);
  const value = tr?.[field];
  return typeof value === "string" ? value : fallback;
}
