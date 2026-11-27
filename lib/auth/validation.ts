const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** حداکثر تعداد ارقام شماره موبایل ایران */
export const IRAN_MOBILE_MAX_DIGITS = 11;

/**
 * پیش‌شماره‌های معتبر اپراتورهای ایران:
 * ۰۹۰۱–۰۹۰۵، ۰۹۱۰–۰۹۳۹، ۰۹۹۰–۰۹۹۹
 */
const IRAN_MOBILE_RE = /^09(0[1-5]|[1-3]\d|9\d)\d{7}$/;

/** فقط ارقام — نرمال‌سازی +98 و محدودیت ۱۱ رقم */
export function sanitizeIranMobileInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("98") && digits.length >= 12) {
    digits = `0${digits.slice(2)}`;
  } else if (
    digits.startsWith("9") &&
    !digits.startsWith("09") &&
    digits.length === 10
  ) {
    digits = `0${digits}`;
  }
  return digits.slice(0, IRAN_MOBILE_MAX_DIGITS);
}

/** نرمال‌سازی شماره موبایل ایران به فرمت ۰۹xxxxxxxxx */
export function normalizeIranMobile(input: string): string {
  return sanitizeIranMobileInput(input);
}

/** حذف فاصله ابتدایی و محدودیت طول هنگام تایپ */
export function sanitizeEmailInput(raw: string): string {
  return raw.replace(/^\s+/, "").slice(0, 254);
}

export function normalizeEmail(input: string): string {
  return sanitizeEmailInput(input).trim().toLowerCase();
}

export function isValidEmail(input: string): boolean {
  const normalized = normalizeEmail(input);
  if (!normalized) return false;
  return EMAIL_RE.test(normalized);
}

export function isValidIranMobile(input: string): boolean {
  const normalized = normalizeIranMobile(input);
  return IRAN_MOBILE_RE.test(normalized);
}

/**
 * کد ملی ایران — همان الگوریتم `App\Rules\ValidNationalCode` در بک‌اند.
 *
 * چرا سمت کلاینت هم لازم است: فرم ایجاد/ویرایش کاربر قبلاً فقط ۱۰ رقم بودن را
 * می‌سنجید، پس کد ملیِ ۱۰ رقمی ولی با رقم کنترلی غلط از فرم رد می‌شد و فقط
 * بعد از رفت‌وبرگشت با سرور خطا می‌گرفت.
 */
export function isValidIranNationalCode(input: string): boolean {
  const code = input.trim();
  if (!/^\d{10}$/.test(code)) return false;
  // کدهای همه‌رقم‌تکراری (۱۱۱۱۱۱۱۱۱۱) از نظر ثبت احوال نامعتبرند
  if (/^(\d)\1{9}$/.test(code)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i += 1) {
    sum += Number(code[i]) * (10 - i);
  }
  const remainder = sum % 11;
  const control = Number(code[9]);

  return remainder < 2 ? control === remainder : control === 11 - remainder;
}
