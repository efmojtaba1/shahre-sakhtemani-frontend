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
import { DEFAULT_LOCALE, LOCALES, LOCALE_DIRECTION } from "@/config/i18n";
import type { LocaleCode } from "@/types";
import {
  formatMessage,
  getDictionary,
  isDictionaryLoaded,
  loadDictionary,
  translateKey,
  type Dictionary,
} from "@/lib/i18n/dictionaries";
import { LOCALE_COOKIE } from "@/lib/i18n/cookies";
import {
  formatDateByLocale,
  formatDateTimeByLocale,
} from "@/lib/i18n/format";

interface LocaleContextValue {
  locale: LocaleCode;
  dir: "rtl" | "ltr";
  dictionary: Dictionary;
  setLocale: (locale: LocaleCode) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  formatDate: (value: string | Date) => string;
  formatDateTime: (value: string | Date) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

interface LocaleProviderProps {
  children: ReactNode;
  initialLocale?: LocaleCode;
  /** پنل ادمین فارسی ثابت — کوکی زبانِ فروشگاه روی آن اثر نگذارد */
  lockLocale?: boolean;
}

/**
 * مدیریت زبان فعال و دیکشنری UI استاتیک
 */
export function LocaleProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
  lockLocale = false,
}: LocaleProviderProps) {
  const [locale, setLocaleState] = useState<LocaleCode>(initialLocale);
  // بارگذاری تنبل دیکشنری زبان غیرفارسی؛ با تغییر نسخه، value دوباره ساخته می‌شود
  const [dictionaryVersion, setDictionaryVersion] = useState(0);

  useEffect(() => {
    if (isDictionaryLoaded(locale)) return;
    let cancelled = false;
    loadDictionary(locale).then(() => {
      if (!cancelled) setDictionaryVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    if (lockLocale) return; // پنل ادمین همیشه فارسی/RTL
    const match = document.cookie.match(/(?:^|; )locale=(fa|en|ar)(?:;|$)/);
    const fromCookie = match?.[1] as LocaleCode | undefined;
    if (fromCookie && LOCALES.includes(fromCookie) && fromCookie !== locale) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- کوکی فقط بعد از mount خواندنی است؛ lazy-init باعث hydration mismatch می‌شود
      setLocaleState(fromCookie);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- یک‌بار همگام با کوکی

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = LOCALE_DIRECTION[locale];
  }, [locale]);

  const setLocale = useCallback((next: LocaleCode) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=31536000`;
  }, []);

  const value = useMemo<LocaleContextValue>(() => {
    const dictionary = getDictionary(locale);
    return {
      locale,
      dir: LOCALE_DIRECTION[locale],
      dictionary,
      setLocale,
      t: (key: string, vars?: Record<string, string | number>) =>
        formatMessage(translateKey(dictionary, key), vars),
      formatDate: (value) => formatDateByLocale(value, locale),
      formatDateTime: (value) => formatDateTimeByLocale(value, locale),
    };
  }, [locale, setLocale, dictionaryVersion]); // eslint-disable-line react-hooks/exhaustive-deps -- dictionaryVersion فقط برای بازسازی بعد از بارگذاری تنبل دیکشنری

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

/**
 * هوک دسترسی به locale و ترجمه UI
 */
export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale باید داخل LocaleProvider استفاده شود.");
  }
  return ctx;
}
