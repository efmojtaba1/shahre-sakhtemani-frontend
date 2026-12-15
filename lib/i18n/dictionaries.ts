import type { LocaleCode } from "@/types";

import fa from "@/messages/fa.json";

export type Dictionary = typeof fa;

/** JSON ترجمه — localeها می‌توانند زیرمجموعه fa باشند؛ fallback در translateKey */
type MessageTree = { [key: string]: string | MessageTree };

// فارسی همیشه استاتیک است (زبان پیش‌فرض و مبنای fallback)؛ بقیهٔ زبان‌ها
// تنبل بارگذاری می‌شوند تا هر سه فایل ترجمه در باندل اولیه نباشند
const FALLBACK: MessageTree = fa;
const DICTIONARIES: Partial<Record<LocaleCode, MessageTree>> = { fa };

const LOADERS: Record<Exclude<LocaleCode, "fa">, () => Promise<{ default: MessageTree }>> = {
  en: () => import("@/messages/en.json"),
  ar: () => import("@/messages/ar.json"),
};

/**
 * دریافت دیکشنری UI بر اساس locale (اگر هنوز بارگذاری نشده، فارسی)
 */
export function getDictionary(locale: LocaleCode): Dictionary {
  return (DICTIONARIES[locale] ?? DICTIONARIES.fa) as Dictionary;
}

export function isDictionaryLoaded(locale: LocaleCode): boolean {
  return Boolean(DICTIONARIES[locale]);
}

/**
 * بارگذاری تنبل دیکشنری زبان‌های غیرفارسی (چانک جدا)
 */
export async function loadDictionary(locale: LocaleCode): Promise<void> {
  if (DICTIONARIES[locale] || locale === "fa") return;
  const mod = await LOADERS[locale as keyof typeof LOADERS]();
  DICTIONARIES[locale] = mod.default;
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
    lookup(FALLBACK, path) ??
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
