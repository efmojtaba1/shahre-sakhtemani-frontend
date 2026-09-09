import { cookies, headers } from "next/headers";
import { getSiteSettings } from "@/lib/server/site-settings";
import { CURRENCY_COOKIE, LOCALE_COOKIE } from "./cookies";
import { detectLocale } from "./detect-locale";
import { displayCurrencyForLocale } from "./locale-currency";
import type { LocaleCode } from "@/types";

function getCountryFromHeaders(headerStore: Headers): string | null {
  return (
    headerStore.get("x-vercel-ip-country") ??
    headerStore.get("cf-ipcountry") ??
    headerStore.get("x-country-code")
  );
}

/**
 * خواندن locale — کوکی، سپس Accept-Language و کشور (IP/CDN)
 */
export async function getServerLocale(): Promise<LocaleCode> {
  const store = await cookies();
  const headerStore = await headers();
  return detectLocale({
    cookie: store.get(LOCALE_COOKIE)?.value,
    acceptLanguage: headerStore.get("accept-language"),
    country: getCountryFromHeaders(headerStore),
  });
}

/**
 * خواندن ارز نمایش — بر اساس زبان و default_currency ادمین
 */
export async function getServerCurrency(): Promise<string> {
  const locale = await getServerLocale();
  let adminCurrency = "IRR";
  try {
    const settings = await getSiteSettings();
    if (settings.default_currency) adminCurrency = settings.default_currency;
  } catch {
    /* fallback */
  }
  return displayCurrencyForLocale(locale, adminCurrency);
}

export { LOCALE_COOKIE, CURRENCY_COOKIE } from "./cookies";
