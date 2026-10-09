/**
 * تبدیل آدرس مستقیم uploads به مسیر پروکسی‌شده
 *
 * روی هاست، docroot وب‌سرور به مسیر Laravel public/ اشاره نمی‌کند و
 * https://api.shahrsakhtemani.ir/uploads/... همیشه ۴۰۴ می‌شود. مسیر
 * نسبی /uploads/... توسط next.config.ts به route عمومی لاراول
 * (/api/uploads/{category}/{filename}) پروکسی می‌شود.
 */
export function uploadedDisplayUrl(url: string): string {
  const trimmed = url?.trim() ?? "";
  if (!trimmed) return trimmed;

  // آدرس مطلق همین بک‌اند → مسیر نسبی پروکسی‌شده
  const match = trimmed.match(/^https?:\/\/[^/]+\/uploads\/(.+)$/i);
  if (match) {
    return `/uploads/${match[1]}`;
  }
  // آدرس نسبی یا با هاست دیگر — دست‌نخورده
  return trimmed;
}
