import type { LocaleCode } from "@/types";

/** BCP-47 با سیستم ارقام مناسب هر زبان */
export function intlLocaleForNumbers(locale: LocaleCode): string {
  if (locale === "fa") return "fa-IR-u-nu-arabext";
  if (locale === "ar") return "ar-SA-u-nu-arab";
  return "en-US-u-nu-latn";
}

export function localeToNumberFormat(locale: LocaleCode): string {
  return intlLocaleForNumbers(locale);
}

/** برچسب Intl برای تاریخ — فارسی شمسی، عربی قمری */
export function intlLocaleForDates(locale: LocaleCode): string {
  if (locale === "fa") return "fa-IR-u-ca-persian";
  if (locale === "ar") return "ar-SA-u-ca-islamic-umalqura-nu-arab";
  return localeToNumberFormat(locale);
}

function parseDateValue(value: string | Date): Date | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const parsed = new Date(`${trimmed}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) return parsed;
    return null;
  }
  if (Number.isNaN(value.getTime())) return null;
  return value;
}

/** تاریخ (روز/ماه/سال) بر اساس زبان — فارسی شمسی */
export function formatDateByLocale(
  value: string | Date,
  locale: LocaleCode,
  options?: Intl.DateTimeFormatOptions
): string {
  const parsed = parseDateValue(value);
  if (!parsed) return typeof value === "string" ? value : "—";

  const defaults: Intl.DateTimeFormatOptions =
    locale === "fa"
      ? {
          calendar: "persian",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }
      : locale === "ar"
        ? {
            calendar: "islamic-umalqura",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }
        : { year: "numeric", month: "2-digit", day: "2-digit" };

  return new Intl.DateTimeFormat(intlLocaleForDates(locale), {
    ...defaults,
    ...options,
  }).format(parsed);
}

/** تاریخ و ساعت بر اساس زبان — فارسی شمسی */
export function formatDateTimeByLocale(
  value: string | Date,
  locale: LocaleCode,
  options?: Intl.DateTimeFormatOptions
): string {
  const parsed = parseDateValue(value);
  if (!parsed) return typeof value === "string" ? value : "—";

  const defaults: Intl.DateTimeFormatOptions =
    locale === "fa"
      ? {
          calendar: "persian",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        }
      : locale === "ar"
        ? {
            calendar: "islamic-umalqura",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          }
        : {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          };

  return new Intl.DateTimeFormat(intlLocaleForDates(locale), {
    ...defaults,
    ...options,
  }).format(parsed);
}

/** ساعت HH:mm با ارقام محلی */
export function formatTimeByLocale(
  value: string | Date,
  locale: LocaleCode
): string {
  if (typeof value === "string" && /^\d{1,2}:\d{2}$/.test(value.trim())) {
    const [h, m] = value.trim().split(":");
    return ensureDigitsForLocale(
      `${h.padStart(2, "0")}:${m.padStart(2, "0")}`,
      locale
    );
  }

  const parsed = parseDateValue(value);
  if (!parsed) return typeof value === "string" ? value : "—";

  const pad = (n: number) => String(n).padStart(2, "0");
  return ensureDigitsForLocale(
    `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
    locale
  );
}

export type FormatMoneyOptions = {
  /** واحد پول قبل از مبلغ — برای فیلدهای LTR در fa/ar */
  unitBeforeAmount?: boolean;
};

export function formatMoney(
  amount: number,
  locale: LocaleCode,
  currencyLabel: string,
  options?: FormatMoneyOptions
): string {
  const formatted = formatAmountDigits(amount, locale);
  if (locale === "en") return `${formatted} IRR`;
  if (options?.unitBeforeAmount) {
    return `${currencyLabel}\u00A0${formatted}`;
  }
  return `${formatted}\u00A0${currencyLabel}`;
}

/** مبلغ داخل فیلد LTR — در fa/ar واحد سمت چپ عدد */
export function formatMoneyInField(
  amount: number,
  locale: LocaleCode,
  currencyLabel: string
): string {
  return formatMoney(amount, locale, currencyLabel, {
    unitBeforeAmount: locale === "fa" || locale === "ar",
  });
}

/** نرمال‌سازی ارقام فارسی/عربی به لاتین برای پارس */
export function normalizeAmountDigits(input: string): string {
  return input
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

const ARABIC_INDIC_ZERO = 0x0660;
const PERSIAN_ZERO = 0x06f0;

/** تبدیل رقم‌های لاتین متن به عربی-هندی (٠١٢…) */
export function toArabicIndicDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) =>
    String.fromCharCode(ARABIC_INDIC_ZERO + Number(d))
  );
}

/** تبدیل رقم‌های لاتین متن به فارسی (۰۱۲…) */
export function toPersianDigits(text: string): string {
  return text.replace(/[0-9]/g, (d) =>
    String.fromCharCode(PERSIAN_ZERO + Number(d))
  );
}

/**
 * اسکریپت بافت برای ارقام هنگام تایپ (مثل تنظیم Context در ورد): مرورگر زبان
 * کیبورد را در اختیار نمی‌گذارد، پس نزدیک‌ترین حرف/رقم قبل از مکان‌نما، اگر نبود
 * بعد از آن، و اگر هیچ بافتی نبود جهت بلوک تصمیم می‌گیرد.
 */
export function digitScriptForContext(
  before: string,
  after: string,
  fallbackDir: "rtl" | "ltr"
): "fa" | "en" {
  const scriptOf = (ch: string): "fa" | "en" | null => {
    if (/[\u0600-\u06ff\u0750-\u077f]/u.test(ch)) return "fa";
    if (/[a-z0-9]/i.test(ch)) return "en";
    return null;
  };
  for (const ch of [...before].reverse()) {
    const script = scriptOf(ch);
    if (script) return script;
  }
  for (const ch of after) {
    const script = scriptOf(ch);
    if (script) return script;
  }
  return fallbackDir === "ltr" ? "en" : "fa";
}

/** ارقام لاتین متن را بر اساس بافتِ هر رشتهٔ عددی به فارسی تبدیل می‌کند (ورودی‌های متنی ساده) */
export function shapeDigitsByContext(text: string, fallbackDir: "rtl" | "ltr"): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    if (!/[0-9]/.test(text[i])) {
      out += text[i];
      i += 1;
      continue;
    }
    let j = i;
    while (j < text.length && /[0-9]/.test(text[j])) j += 1;
    const run = text.slice(i, j);
    out +=
      digitScriptForContext(text.slice(0, i), text.slice(j), fallbackDir) === "fa"
        ? toPersianDigits(run)
        : run;
    i = j;
  }
  return out;
}

/** خروجی نهایی ارقام بر اساس locale */
export function ensureDigitsForLocale(text: string, locale: LocaleCode): string {
  const latin = normalizeAmountDigits(text);
  if (locale === "ar") return toArabicIndicDigits(latin);
  if (locale === "fa") return toPersianDigits(latin);
  return latin;
}

/**
 * جداکنندهٔ هزارگان/اعشار را به کاراکترهای همه‌جا-baseline تبدیل می‌کند.
 *
 * «٬» (U+066C) و «٫» (U+066B) در فونت‌های fallback (Noto Naskh اندروید، Times،
 * Arial و…) به‌صورت بالا-خط (superscript) رندر می‌شوند و در موبایل «بالای عدد»
 * دیده می‌شوند؛ کاما/نقطهٔ ASCII در همهٔ فونت‌ها روی خط پایه‌اند و ظاهر دسکتاپ
 * را روی هر دستگاهی تکرار می‌کنند. bidi هم امن است: CS بین دو رقم هم‌نوع
 * (W4) به خود اعداد می‌پیوندد و ترتیب نمایش عوض نمی‌شود.
 */
export function normalizeNumberSeparators(text: string): string {
  return text.replace(/\u066C/g, ",").replace(/\u066B/g, ".");
}

/** استخراج مبلغ عددی از متن ورودی (با یا بدون جداکننده هزارگان) */
export function parseAmountInput(input: string): number {
  const digits = normalizeAmountDigits(input).replace(/\D/g, "");
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * ورودی عددی متنی را به رشتهٔ لاتین امن تبدیل می‌کند (state همیشه لاتین می‌ماند).
 * ارقام فارسی/عربی نرمال می‌شوند و کاراکترهای غیرمجاز حذف؛ در حالت اعشاری
 * فقط یک نقطه نگه داشته می‌شود. نمایش با `ensureDigitsForLocale` انجام می‌شود.
 */
export function sanitizeNumericInput(
  raw: string,
  options?: { allowDecimal?: boolean }
): string {
  // جداکنندهٔ اعشار فارسی/عربی (٫ U+066B) و کامای هزارگان (٬ U+066C) هم نرمال می‌شوند
  const latin = normalizeAmountDigits(normalizeNumberSeparators(raw));
  if (!options?.allowDecimal) return latin.replace(/\D/g, "");
  const [head, ...rest] = latin.replace(/[^\d.]/g, "").split(".");
  return rest.length > 0 ? `${head}.${rest.join("")}` : head;
}

/** نمایش مبلغ با جداکننده هزارگان برای فیلد ورودی */
export function formatAmountDigits(
  amount: number,
  locale: LocaleCode,
  options?: Intl.NumberFormatOptions
): string {
  if (!Number.isFinite(amount) || amount < 0) return "";
  const formatted = amount.toLocaleString(intlLocaleForNumbers(locale), options);
  return ensureDigitsForLocale(normalizeNumberSeparators(formatted), locale);
}

/** نمایش اعداد صحیح (تعداد، شمارش) با ارقام مناسب locale */
export function formatIntegerDigits(value: number, locale: LocaleCode): string {
  if (!Number.isFinite(value)) return "";
  if (locale === "en") {
    return String(Math.round(value));
  }
  const formatted = Math.round(value).toLocaleString(intlLocaleForNumbers(locale), {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  });
  return ensureDigitsForLocale(normalizeNumberSeparators(formatted), locale);
}

/** ویژگی‌های نمایش عدد در UI — جداسازی bidi و فونت مناسب */
export function localeNumericDisplayAttrs(locale: LocaleCode): {
  dir?: "ltr" | "rtl";
  lang?: string;
  className?: string;
} {
  if (locale === "en") {
    return { dir: "ltr", lang: "en", className: "latin-digits" };
  }
  if (locale === "ar") {
    return { dir: "rtl", lang: "ar", className: "arabic-digits" };
  }
  if (locale === "fa") {
    return { dir: "rtl", lang: "fa", className: "persian-digits" };
  }
  return {};
}

/** مقدار فیلد مبلغ — صفر اختیاری به رشته خالی */
export function formatAmountInputValue(
  amount: number,
  locale: LocaleCode,
  emptyWhenZero = true
): string {
  if (emptyWhenZero && amount === 0) return "";
  return formatAmountDigits(amount, locale);
}

/** تاریخ شمسی عددی: روز-ماه-سال (سال در سمت راست در نمایش LTR) */
export function formatPersianDateNumeric(
  value: string | Date,
  separator = "-"
): string {
  const parsed = parseDateValue(value);
  if (!parsed) return typeof value === "string" ? value : "—";

  try {
    const parts = new Intl.DateTimeFormat(intlLocaleForDates("fa"), {
      calendar: "persian",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(parsed);

    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((p) => p.type === type)?.value ?? "";

    return [part("day"), part("month"), part("year")].join(separator);
  } catch {
    return typeof value === "string" ? value : "—";
  }
}
