import type { MockAdminUser } from "@/data/mock-panel-data";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import type { LocaleCode } from "@/types";

export function formatAdminUserAddress(user: MockAdminUser): string | undefined {
  const parts = [user.province, user.city, user.street_address].filter(Boolean);
  return parts.length > 0 ? parts.join("، ") : undefined;
}

/**
 * ستون مشتری در لیست سفارش‌ها — وقتی فقط شماره تماس ثبت شده (فروش حضوری/بدون نام)،
 * همان قالب فرم «مشاهده کاربر» را می‌گیرد: ارقام بومی زبان و گروه‌بندی ۴-۳-۴.
 */
export function formatAdminOrderCustomer(
  customer: string | null | undefined,
  locale: LocaleCode
): string {
  const value = (customer ?? "").trim();
  if (!value) return "—";
  const digits = value.replace(/\D/g, "");
  // فقط وقتی رشته واقعاً یک شماره است (نه نام حاوی رقم) قالب شماره اعمال شود
  if (digits.length >= 10 && /^[\d+\-()\s]+$/.test(value)) {
    return formatMobileForDisplay(value, locale);
  }
  return value;
}

export function adminUserRoleLabel(
  role: string,
  t: (key: string) => string
): string {
  const labels: Record<string, string> = {
    customer: t("admin.customer"),
    user: t("admin.roleUser"),
    seller: t("admin.roleSeller"),
    supplier: t("admin.roleSupplier"),
    admin: t("admin.roleAdmin"),
    super_admin: t("admin.roleSuperAdmin"),
  };
  return labels[role.trim().toLowerCase().replace(/[\s-]+/g, "_")] ?? role;
}

/** نام‌های سیستمی نقش پیک — courier در پنل ساخته می‌شود، driver معادل آن */
const COURIER_ROLE_SLUGS = new Set(["courier", "driver", "peyk", "pyk"]);

/** «راننده» هم همان مدارک پیک را دارد؛ ممکن است برچسب نقش فارسی باشد */
const COURIER_ROLE_LABEL_PATTERN = /پیک|راننده|courier|driver/i;

/**
 * آیا این نقش، پیک است؟ (مدارک شناسایی + گواهینامه + کارت خودرو)
 * برچسب هم چک می‌شود چون نقش‌های ساخته‌شده در پنل ممکن است نام سیستمی
 * غیرمنتظره بگیرند (مثلاً «راننده» → slug تولیدشده، نه driver).
 */
export function isAdminCourierRole(
  roleName: string,
  roleLabel?: string
): boolean {
  const slug = roleName.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (COURIER_ROLE_SLUGS.has(slug)) return true;
  return COURIER_ROLE_LABEL_PATTERN.test(roleLabel ?? "");
}
