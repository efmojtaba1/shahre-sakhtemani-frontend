"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  convertPrice,
  DEFAULT_EXCHANGE_RATES,
  formatPrice,
} from "@/lib/currency/index";
import { formatCardPrice as buildCardPrice } from "@/lib/currency/card-price";
import type { CardPriceDisplay } from "@/lib/currency/card-price";
import {
  currencyUnitKey,
  isStoreCurrencyCode,
} from "@/lib/currency/store-currency";
import { displayCurrencyForLocale } from "@/lib/i18n/locale-currency";
import { CURRENCY_COOKIE } from "@/lib/i18n/cookies";
import {
  formatAmountDigits,
  formatMoney,
  formatMoneyInField,
} from "@/lib/i18n/format";
import { useShopSettings } from "@/hooks/queries/use-shop-settings";
import { useExchangeRates } from "@/hooks/queries/use-exchange-rates";
import type { ExchangeRate } from "@/types";
import { useLocale } from "./LocaleProvider";

function usesLocalizedUnitSuffix(code: string): boolean {
  return (
    code === "IRR" ||
    code === "IRT" ||
    ["AED", "SAR", "QAR", "KWD", "BHD", "OMR"].includes(code)
  );
}

interface CurrencyContextValue {
  /** ارز نمایش فعال (بر اساس زبان + تنظیمات ادمین) */
  currency: string;
  /** ارز پایه فروشگاه از تنظیمات ادمین */
  storeCurrency: string;
  /** برچسب واحد پول برای لیبل‌ها و placeholderها */
  unitLabel: string;
  rates: ExchangeRate[];
  setCurrency: (code: string) => void;
  formatAmount: (amountInBase: number) => string;
  formatMoney: (amountInBase: number) => string;
  /** مبلغ در فیلد LTR — واحد در fa/ar سمت چپ عدد */
  formatMoneyInField: (amountInBase: number) => string;
  /** فقط عدد فرمت‌شده (بِی‌واحد پول) — برای ردیف‌های فاکتور */
  formatMoneyNoUnit: (amountInBase: number) => string;
  formatCardPrice: (amountInBase: number) => CardPriceDisplay;
  convert: (amountInBase: number) => number;
  /** متغیر { unit } برای ترجمه */
  unitVars: { unit: string };
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

interface CurrencyProviderProps {
  children: ReactNode;
  initialCurrency?: string;
}

/**
 * مدیریت ارز — واحد نمایش با زبان و default_currency ادمین هماهنگ می‌شود
 */
export function CurrencyProvider({
  children,
  initialCurrency = "IRR",
}: CurrencyProviderProps) {
  const { locale, t } = useLocale();
  const { data: shopSettings } = useShopSettings();
  const storeCurrency = useMemo(() => {
    const code = shopSettings?.default_currency ?? initialCurrency;
    return isStoreCurrencyCode(code) ? code : "IRR";
  }, [shopSettings?.default_currency, initialCurrency]);

  const displayCurrency = useMemo(
    () => displayCurrencyForLocale(locale, storeCurrency),
    [locale, storeCurrency]
  );

  const unitLabel = t(currencyUnitKey(displayCurrency));

  const { data: rates = DEFAULT_EXCHANGE_RATES } = useExchangeRates();

  // currency از locale/storeCurrency مشتق می‌شود؛ انتخاب دستی کاربر (setCurrency)
  // تا تغییر بعدیِ locale/storeCurrency به‌صورت override حفظ می‌شود
  const [override, setOverride] = useState<{ syncKey: string; code: string } | null>(
    null
  );
  const syncKey = `${locale}\u0000${storeCurrency}`;
  const currency =
    override && override.syncKey === syncKey ? override.code : displayCurrency;

  useEffect(() => {
    document.cookie = `${CURRENCY_COOKIE}=${displayCurrency};path=/;max-age=31536000`;
  }, [displayCurrency]);

  const setCurrency = useCallback(
    (code: string) => {
      setOverride({ syncKey, code });
      document.cookie = `${CURRENCY_COOKIE}=${code};path=/;max-age=31536000`;
    },
    [syncKey]
  );

  const unitVars = useMemo(() => ({ unit: unitLabel }), [unitLabel]);
  const suffixLabel = usesLocalizedUnitSuffix(currency) ? unitLabel : undefined;

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      storeCurrency,
      unitLabel,
      rates,
      setCurrency,
      unitVars,
      convert: (amount) => convertPrice(amount, currency, rates),
      formatAmount: (amount) =>
        formatPrice(
          convertPrice(amount, currency, rates),
          currency,
          locale,
          suffixLabel
        ),
      formatMoney: (amount) => formatMoney(amount, locale, unitLabel),
      formatMoneyInField: (amount) =>
        formatMoneyInField(amount, locale, unitLabel),
      formatMoneyNoUnit: (amount) => formatAmountDigits(amount, locale),
      formatCardPrice: (amount) =>
        buildCardPrice(amount, currency, locale, rates, suffixLabel),
    }),
    [currency, storeCurrency, unitLabel, rates, locale, setCurrency, unitVars, suffixLabel]
  );

  return (
    <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
  );
}

/**
 * هوک تبدیل و نمایش قیمت
 */
export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency باید داخل CurrencyProvider استفاده شود.");
  }
  return ctx;
}
