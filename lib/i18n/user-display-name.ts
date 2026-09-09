import { isSystemAdminAccount } from "@/lib/admin-user-status";

/**
 * نام نمایشی کاربر — برای نقش admin برچسب i18n به‌جای نام ثابت دیتابیس
 */
export function getUserDisplayName(
  user: { name: string; role?: string },
  t: (key: string) => string
): string {
  if (user.role && isSystemAdminAccount(user.role)) {
    return t("auth.systemAdminName");
  }
  return user.name;
}
