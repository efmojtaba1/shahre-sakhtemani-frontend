import { formatAmountDigits, normalizeAmountDigits, toPersianDigits } from "@/lib/i18n/format";

export function normalizeCustomerSearchText(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک");
}

export function formatPhoneDisplay(raw: string, loc: string, mobile = false): string {
  const latin = normalizeAmountDigits(raw).replace(/\D/g, "");
  if (!latin) return "";
  // در موبایل بدون فاصله‌گذاری گروهی — فیلد باریک است و متن وسط‌چین
  // از دو طرف بیرون می‌زند (فیلدهای عددی باید وسط فرم بمانند).
  const grouped =
    !mobile && latin.length === 11
      ? `${latin.slice(0, 4)} ${latin.slice(4, 7)} ${latin.slice(7)}`
      : latin;
  return loc === "fa" ? toPersianDigits(grouped) : grouped;
}

export function formatNationalCodeDisplay(raw: string, loc: string): string {
  const latin = normalizeAmountDigits(raw).replace(/\D/g, "");
  if (!latin) return "";
  return loc === "fa" ? toPersianDigits(latin) : latin;
}

export function parseUnitPrice(value: string): number {
  const normalized = value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[٬،,\s]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export function applyNumericDigitDisplay(
  input: HTMLInputElement,
  locale: Parameters<typeof formatAmountDigits>[1],
  group = false,
): string {
  const raw = input.value;
  const caret = input.selectionStart ?? raw.length;
  const latinRaw = normalizeAmountDigits(raw);
  const digitsBefore = (latinRaw.slice(0, caret).match(/\d/g) ?? []).length;
  const digits = latinRaw.replace(/\D/g, "");
  const display = group
    ? digits
      ? formatAmountDigits(Number(digits), locale)
      : ""
    : locale === "fa"
      ? toPersianDigits(digits)
      : digits;
  if (input.value !== display) {
    input.value = display;
    let position = 0;
    let seen = 0;
    const digitRe = /[0-9\u06F0-\u06F9\u0660-\u0669]/;
    while (position < display.length && seen < digitsBefore) {
      if (digitRe.test(display[position])) seen += 1;
      position += 1;
    }
    input.setSelectionRange(position, position);
  }
  return display;
}

export function paymentMethodLabel(method: string, t: (key: string) => string): string {
  const labels: Record<string, string> = {
    cash: "admin.posMethodCash",
    pos: "admin.posMethodPos",
    card_to_card: "admin.posMethodCardToCard",
    wallet: "admin.posMethodWallet",
    credit: "admin.posMethodCredit",
  };
  const label = labels[method];
  return label ? t(label) : method;
}
