import { ensureDigitsForLocale } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";

/** نمایش شماره موبایل برای UI — ارقام بومی و فاصله‌گذاری خوانا */
export function formatMobileForDisplay(
  mobile: string,
  locale: LocaleCode
): string {
  const digits = mobile.replace(/\D/g, "");
  let grouped = digits;

  if (digits.length === 11 && digits.startsWith("09")) {
    grouped = `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  } else if (digits.length === 10 && digits.startsWith("9")) {
    grouped = `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }

  return ensureDigitsForLocale(grouped, locale);
}
