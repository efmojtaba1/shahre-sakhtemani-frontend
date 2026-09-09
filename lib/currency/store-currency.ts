/** ارزهای قابل انتخاب در تنظیمات فروشگاه */
export const STORE_CURRENCY_CODES = [
  "IRR",
  "IRT",
  "USD",
  "EUR",
  "AED",
  "SAR",
  "QAR",
  "KWD",
  "BHD",
  "OMR",
] as const;

export type StoreCurrencyCode = (typeof STORE_CURRENCY_CODES)[number];

export function isStoreCurrencyCode(code: string): code is StoreCurrencyCode {
  return (STORE_CURRENCY_CODES as readonly string[]).includes(code);
}

/** کلید i18n برچسب واحد پول */
export function currencyUnitKey(code: string): string {
  return `currency.units.${code}`;
}

/** برچسب واحد برای پیام‌های سرور (فارسی) */
export const CURRENCY_UNIT_FA: Record<string, string> = {
  IRR: "تومان",
  IRT: "ریال",
  USD: "دلار",
  EUR: "یورو",
  AED: "درهم",
  SAR: "ریال سعودی",
  QAR: "ریال قطری",
  KWD: "دینار کویتی",
  BHD: "دینار بحرینی",
  OMR: "ریال عمانی",
};

export function currencyUnitLabelFa(code: string): string {
  return CURRENCY_UNIT_FA[code] ?? code;
}
