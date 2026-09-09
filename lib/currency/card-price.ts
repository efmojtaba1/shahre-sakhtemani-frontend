import { convertPrice } from "@/lib/currency/index";
import { formatAmountDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import type { ExchangeRate } from "@/types";

export type CardPriceDisplay =
  | { kind: "rial"; text: string }
  | { kind: "symbol"; amount: string; symbol: string };

const CURRENCY_SYMBOL: Record<string, string> = {
  USD: "$",
  EUR: "€",
};

const SUFFIX_CURRENCIES = new Set([
  "IRR",
  "IRT",
  "AED",
  "SAR",
  "QAR",
  "KWD",
  "BHD",
  "OMR",
]);

/**
 * فرمت قیمت کارت محصول — ریال متنی؛ دلار/یورو با نماد و فاصله سمت راست مبلغ
 */
export function formatCardPrice(
  amountInBase: number,
  currencyCode: string,
  locale: LocaleCode,
  rates: ExchangeRate[],
  unitLabel?: string
): CardPriceDisplay {
  const amount = convertPrice(amountInBase, currencyCode, rates);
  const fractionOpts: Intl.NumberFormatOptions =
    currencyCode === "USD" || currencyCode === "EUR"
      ? { maximumFractionDigits: 2, minimumFractionDigits: 0 }
      : { maximumFractionDigits: 0, minimumFractionDigits: 0 };

  if (SUFFIX_CURRENCIES.has(currencyCode)) {
    const fallback =
      currencyCode === "IRT"
        ? "ریال"
        : currencyCode === "IRR"
          ? "تومان"
          : currencyCode;
    const suffix = unitLabel?.trim() || fallback;
    return {
      kind: "rial",
      text: `${formatAmountDigits(amount, locale, fractionOpts)} ${suffix}`,
    };
  }

  const symbol = CURRENCY_SYMBOL[currencyCode] ?? currencyCode;
  const amountStr = formatAmountDigits(amount, locale, fractionOpts);

  return { kind: "symbol", amount: amountStr, symbol };
}
