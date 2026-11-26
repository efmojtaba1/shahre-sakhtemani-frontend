import type { AdminUserAccountStatus } from "@/lib/admin-user-status";

/** کلاس پایه — تعریف CSS در app/globals.css (.admin-action-btn) */
export const ADMIN_ACTION_BTN = "admin-action-btn";

/** تأیید / فعال‌سازی — hover سبز */
export const ADMIN_ACTION_SUCCESS = `${ADMIN_ACTION_BTN} admin-action-btn--success`;

/** غیرفعال‌سازی — hover کهربایی */
export const ADMIN_ACTION_WARNING = `${ADMIN_ACTION_BTN} admin-action-btn--warning`;

/** رد / بن — hover قرمز */
export const ADMIN_ACTION_DANGER = `${ADMIN_ACTION_BTN} admin-action-btn--danger`;

/** عملیات خنثی (اختیاری) — hover نارنجی برند */
export const ADMIN_ACTION_NEUTRAL = `${ADMIN_ACTION_BTN} admin-action-btn--neutral`;

/** نمایش ثابت «همیشه فعال» — شبیه دکمه فعال، غیرقابل کلیک */
export const ADMIN_ACTION_SUCCESS_STATIC = `${ADMIN_ACTION_SUCCESS} admin-action-btn--static`;

/**
 * حداقل عرض ستون عملیات در دسکتاپ.
 * سه دکمه یا بیشتر به ستون پهن‌تر نیاز دارد وگرنه متن دکمه‌ها دوخطی می‌شود.
 * استاتیک نوشته شده‌اند چون Tailwind کلاسِ ساخته‌شده در زمان اجرا را کامپایل نمی‌کند.
 */
export const ADMIN_ACTIONS_DEFAULT_COL_CLASS = "lg:min-w-[11rem]";
export const ADMIN_ACTIONS_WIDE_COL_CLASS = "lg:min-w-[16rem]";

/**
 * نسخهٔ مینیمال دکمه‌های ستون عملیات — پدینگ و فونت کمی کوچک‌تر.
 * فقط در ستون عملیات جدول کاربران استفاده می‌شود؛ دکمهٔ اصلی پنل دست‌نخورده می‌ماند.
 */
export const ADMIN_ACTION_COMPACT = "admin-action-btn--compact";

/** حذف — همان استایل outline؛ فقط متن قرمز */
export const ADMIN_ACTION_DELETE_TEXT = `${ADMIN_ACTION_BTN} text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300`;

export function adminActionClassForTargetStatus(
  targetStatus: AdminUserAccountStatus
): string {
  switch (targetStatus) {
    case "active":
      return ADMIN_ACTION_SUCCESS;
    case "inactive":
      return ADMIN_ACTION_WARNING;
    case "banned":
      return ADMIN_ACTION_DANGER;
  }
}

export function adminActionGrowClass(fillColumn: boolean): string {
  return fillColumn ? "admin-action-btn--grow" : "admin-action-btn--shrink";
}

export function adminTableActionsRowClass(
  fillColumn: boolean,
  mobileCompact = false,
  /** دکمه‌ها هرگز به خط بعد نشکنند (همه در یک ردیف) */
  nowrap = false,
  /**
   * تعداد دکمه‌های ردیف — عرض ستون عملیات دسکتاپ با آن بزرگ‌تر می‌شود.
   * کلاس‌ها استاتیک‌اند چون Tailwind کلاس پویا را کامپایل نمی‌کند.
   */
  buttonCount = 2
): string {
  const minWidthClass =
    buttonCount >= 3 ? ADMIN_ACTIONS_WIDE_COL_CLASS : ADMIN_ACTIONS_DEFAULT_COL_CLASS;
  const wrapClass = nowrap ? "flex-nowrap" : "flex-wrap";
  if (!fillColumn) {
    if (mobileCompact) {
      return `flex w-full ${wrapClass} items-center justify-center gap-2 max-lg:gap-1.5`;
    }
    return `flex ${wrapClass} items-center gap-2`;
  }
  if (mobileCompact) {
    return `flex w-full min-w-0 flex-nowrap items-center justify-center max-lg:gap-1 ${minWidthClass} gap-2`;
  }
  return `flex w-full ${minWidthClass} items-stretch gap-2 ${nowrap ? "flex-nowrap" : ""}`.trim();
}
