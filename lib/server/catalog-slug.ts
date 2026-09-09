import { getServerLocale } from "@/lib/i18n/server";
import { slugify } from "@/lib/slugify";
import type { LocaleCode } from "@/types";

const FALLBACK_BY_LOCALE: Record<LocaleCode, string> = {
  fa: "مورد",
  en: "item",
  ar: "عنصر",
};

/**
 * ساخت slug خودکار از نام — بر اساس زبان جاری (کوکی/مرورگر).
 * متن ورودی همان زبان کاربر حفظ می‌شود (فارسی/عربی/انگلیسی).
 */
export async function autoSlugFromName(
  name: string,
  fallbackPrefix?: string
): Promise<string> {
  const locale = await getServerLocale();
  const prefix = fallbackPrefix ?? FALLBACK_BY_LOCALE[locale];
  return slugify(name.trim(), prefix);
}
