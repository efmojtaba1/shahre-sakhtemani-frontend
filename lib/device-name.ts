/**
 * نام خوانا برای دستگاه/مرورگر فعلی — برای نام‌گذاری خودکار کلیدهای عبور.
 * نمونه: «Chrome روی ویندوز» / «Safari روی آیفون»
 *
 * کاربر می‌تواند دراینجا نام دستگاه را دستی هم وارد کند (پارامتر override).
 */
export function deviceDisplayName(override?: string | null): string {
  if (override && override.trim()) return override.trim();

  if (typeof navigator === "undefined" || !navigator.userAgent) return "دستگاه ناشناخته";

  const ua = navigator.userAgent;

  // ── مرورگر ──
  let browser = "مرورگر";
  if (/Edg\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/Firefox\//.test(ua)) browser = "Firefox";
  else if (/Chrome\//.test(ua) && !/Chromium/.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua) && !/Chrome/.test(ua)) browser = "Safari";

  // ── سیستم‌عامل / دستگاه ──
  let os = "";
  if (/iPhone/.test(ua)) os = "آیفون";
  else if (/iPad/.test(ua)) os = "آیپد";
  else if (/Android/.test(ua)) os = "اندروید";
  else if (/Windows/.test(ua)) os = "ویندوز";
  else if (/Mac OS X/.test(ua)) os = "مک";
  else if (/Linux/.test(ua)) os = "لینوکس";

  return os ? `${browser} روی ${os}` : browser;
}
