/**
 * مسیرهایی که ویجت پشتیبانی/چت (لانچر، منو، پنل AI) در آن‌ها نمایش داده نمی‌شود —
 * صفحات احراز هویت + پنل ادمین (ویجت راهنما/چت/تماس مخصوص فروشگاه است، نه ادمین).
 */
export const HIDDEN_SUPPORT_PATHS = [
  "/login",
  "/register",
  "/recover",
  "/receiver",
  "/auth",
  "/admin",
];

export function isSupportHiddenOn(pathname: string | null) {
  return HIDDEN_SUPPORT_PATHS.some((p) => pathname === p || pathname?.startsWith(p + "/"));
}
