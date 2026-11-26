import { normalizeAmountDigits, toPersianDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";

/**
 * نمایش شمارهٔ تماس داخل فیلد — گروه‌بندی ۴-۳-۴ و ارقام بومی.
 *
 * چرا جدا از state: مقدار ذخیره‌شده همیشه رقمی خالص است (برای API و اعتبارسنجی)،
 * ولی چیزی که کاربر می‌بیند فاصله‌گذاری‌شده است. اگر این تبدیل در `value` هر
 * رندر دوباره انجام شود و caret بازگردانده نشود، در تایپ وسط فیلد پرش می‌کند.
 */

const DIGIT_RE = /[0-9\u06F0-\u06F9\u0660-\u0669]/;

/** ۰۹۱۲۳۴۵۶۷۸۹ ← «۰۹۱۲ ۳۴۵ ۶۷۸۹» (فقط طول ۱۱) */
export function groupPhoneDigits(digits: string): string {
  const latin = digits.replace(/\D/g, "");
  if (latin.length !== 11) return latin;
  return `${latin.slice(0, 4)} ${latin.slice(4, 7)} ${latin.slice(7)}`;
}

/** مقدار نمایشی فیلد از روی ارقام خالص */
export function phoneDisplayValue(digits: string, locale: LocaleCode): string {
  const grouped = groupPhoneDigits(digits);
  return locale === "fa" ? toPersianDigits(grouped) : grouped;
}

/**
 * مقدار فیلد را به شکل گروه‌بندی‌شده بازنویسی می‌کند و caret را بر اساس
 * «تعداد رقم‌های قبل از caret» برمی‌گرداند — دقیقاً همان الگوی POS.
 */
export function applyGroupedPhoneDisplay(
  input: HTMLInputElement,
  locale: LocaleCode
): { display: string; digits: string } {
  const raw = input.value;
  const caret = input.selectionStart ?? raw.length;
  const digitsBefore = (normalizeAmountDigits(raw.slice(0, caret)).match(/\d/g) ?? [])
    .length;
  const digits = normalizeAmountDigits(raw).replace(/\D/g, "");
  const display = phoneDisplayValue(digits, locale);

  if (input.value !== display) {
    input.value = display;
    // caret بعد از n-امین رقم می‌نشیند؛ جداکننده‌ها رد می‌شوند
    let position = 0;
    let seen = 0;
    while (position < display.length && seen < digitsBefore) {
      if (DIGIT_RE.test(display[position])) seen += 1;
      position += 1;
    }
    input.setSelectionRange(position, position);
  }

  return { display, digits };
}
