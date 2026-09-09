import type { LocaleCode } from "@/types";

import fa from "@/messages/fa.json";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

export type Dictionary = typeof fa;

/** JSON ترجمه — localeها می‌توانند زیرمجموعه fa باشند؛ fallback در translateKey */
type MessageTree = { [key: string]: string | MessageTree };

const DICTIONARIES: Record<LocaleCode, MessageTree> = {
  fa,
  en,
  ar,
};

/**
 * دریافت دیکشنری UI استاتیک بر اساس locale
 */
export function getDictionary(locale: LocaleCode): Dictionary {
  return (DICTIONARIES[locale] ?? DICTIONARIES.fa) as Dictionary;
}

/**
 * دسترسی به کلید تو در تو — مثال: t(dict, 'common.save')
 */
function lookup(dict: MessageTree, path: string): string | null {
  const keys = path.split(".");
  let current: unknown = dict;

  for (const key of keys) {
    if (
      current &&
      typeof current === "object" &&
      key in (current as Record<string, unknown>)
    ) {
      current = (current as Record<string, unknown>)[key];
    } else {
      return null;
    }
  }

  return typeof current === "string" ? current : null;
}

/** ترجمه با fallback به فارسی اگر کلید در locale فعلی نبود */
export function translateKey(dict: MessageTree, path: string): string {
  return (
    lookup(dict, path) ??
    lookup(DICTIONARIES.fa, path) ??
    path
  );
}

/** جایگزینی {key} در متن ترجمه */
export function formatMessage(
  template: string,
  vars?: Record<string, string | number>
): string {
  if (!vars) return template;
  return Object.entries(vars).reduce(
    (text, [key, value]) =>
      text.replace(new RegExp(`\\{${key}\\}`, "g"), String(value)),
    template
  );
}
