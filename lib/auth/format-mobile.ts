import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { groupPhoneDigits } from "@/lib/phone-input-display";
import type { LocaleCode } from "@/types";

/**
 * نمایش شماره تماس برای UI — ارقام بومی و فاصله‌گذاری خوانا.
 *
 * موبایل (شروع با 09): ۴-۳-۴ و تلفن ثابت (هر شمارهٔ دیگر): ۳-۴-۴.
 * گروه‌بندی از `groupPhoneDigits` می‌آید تا فرم ویرایش و فرم مشاهده دقیقاً یک
 * الگو داشته باشند.
 */
export function formatMobileForDisplay(
  mobile: string,
  locale: LocaleCode
): string {
  return ensureDigitsForLocale(groupPhoneDigits(mobile.replace(/\D/g, "")), locale);
}
