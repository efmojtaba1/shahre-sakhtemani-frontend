/**
 * مقادیر قابل سفارش (پله‌های فروش عمده) — منطق متن «۲۴، ۴۸، ۹۶» جدا از کامپوننت
 * تا مستقل تست شود؛ رفتار عیناً همان قبلی است.
 */

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

const toLatin = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));

/** متن آزاد → لیست مرتب و یکتای اعداد مثبت (جداکننده فارسی/لاتین/فاصله) */
export function parseStepsText(text: string): number[] {
  return text
    .split(/[،,\s]+/)
    .map((s) => parseInt(toLatin(s.replace(/[^0-9۰-۹]/g, "")), 10))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b)
    .filter((n, i, arr) => arr.indexOf(n) === i);
}

export function serializeSteps(steps: number[]): string {
  return steps.join("، ");
}

/** افزودن مقدار از باکس ورودی؛ null یعنی ورودی خالی/نامعتبر است */
export function addStep(steps: number[], input: string): number[] | null {
  const raw = input.replace(/[^0-9۰-۹]/g, "");
  if (!raw) return null;
  const n = parseInt(toLatin(raw), 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  return [...steps, n]
    .sort((a, b) => a - b)
    .filter((v, i, arr) => arr.indexOf(v) === i);
}

export function removeStep(steps: number[], value: number): number[] {
  return steps.filter((s) => s !== value);
}
