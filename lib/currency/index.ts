import {
  formatAmountDigits,
  intlLocaleForNumbers,
  normalizeNumberSeparators,
} from "@/lib/i18n/format";
import type { ExchangeRate, LocaleCode } from "@/types";

/** نرخ‌های پیش‌فرض تا دریافت از API */
export const DEFAULT_EXCHANGE_RATES: ExchangeRate[] = [
  {
    id: 1,
    currency_code: "IRR",
    rate: 1,
    is_default: true,
    updated_at: new Date().toISOString(),
  },
  {
    id: 2,
    currency_code: "USD",
    rate: 0.000024,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 3,
    currency_code: "EUR",
    rate: 0.000022,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 4,
    currency_code: "IRT",
    rate: 1,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 5,
    currency_code: "AED",
    rate: 0.000088,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 6,
    currency_code: "SAR",
    rate: 0.00009,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 7,
    currency_code: "QAR",
    rate: 0.000087,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 8,
    currency_code: "KWD",
    rate: 0.0000074,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 9,
    currency_code: "BHD",
    rate: 0.000009,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
  {
    id: 10,
    currency_code: "OMR",
    rate: 0.0000092,
    is_default: false,
    updated_at: new Date().toISOString(),
  },
];

/** برچسب نمایشی ارزها */
export const CURRENCY_LABELS: Record<string, string> = {
  IRR: "IRR",
  IRT: "IRT",
  USD: "USD",
  EUR: "EUR",
  AED: "AED",
  SAR: "SAR",
  QAR: "QAR",
  KWD: "KWD",
  BHD: "BHD",
  OMR: "OMR",
};

/** کد کوتاه برای نوبار */
export const CURRENCY_SHORT: Record<string, string> = {
  IRR: "IRR",
  IRT: "IRT",
  USD: "USD",
  EUR: "EUR",
  AED: "AED",
  SAR: "SAR",
  QAR: "QAR",
  KWD: "KWD",
  BHD: "BHD",
  OMR: "OMR",
};

/**
 * تبدیل مبلغ از ارز پایه (IRR) به ارز هدف
 */
export function convertPrice(
  amountInBase: number,
  targetCurrency: string,
  rates: ExchangeRate[]
): number {
  const baseRate = rates.find((r) => r.is_default)?.rate ?? 1;
  const targetRate =
    rates.find((r) => r.currency_code === targetCurrency)?.rate ?? baseRate;

  if (targetCurrency === rates.find((r) => r.is_default)?.currency_code) {
    return amountInBase;
  }

  return Math.round((amountInBase / baseRate) * targetRate * 100) / 100;
}

/**
 * فرمت نمایش قیمت بر اساس locale و currency
 */
export function formatPrice(
  amount: number,
  currencyCode: string,
  locale: LocaleCode,
  unitLabel?: string
): string {
  const label = CURRENCY_LABELS[currencyCode] ?? currencyCode;

  if (currencyCode === "IRR" || currencyCode === "IRT") {
    const suffix = unitLabel?.trim() || (currencyCode === "IRT" ? "ریال" : "تومان");
    return `${formatAmountDigits(amount, locale)} ${suffix}`;
  }

  try {
    return normalizeNumberSeparators(
      new Intl.NumberFormat(intlLocaleForNumbers(locale), {
        style: "currency",
        currency: currencyCode,
        maximumFractionDigits: 2,
      }).format(amount)
    );
  } catch {
    return `${formatAmountDigits(amount, locale)} ${label}`;
  }
}
