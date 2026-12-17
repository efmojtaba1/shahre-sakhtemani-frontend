/** ارتفاع و چیدمان پنل لیست ادمین هم‌تراز با سایدبار داشبورد */
export const ADMIN_SIDEBAR_MATCH_STACK_CLASS =
  "flex min-h-0 w-full min-w-0 flex-col gap-2 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

/**
 * نمای زیر lg صفحه‌های فهرست ادمین: نوار موبایل، عنوان لیست و باکس سرچ ثابت می‌مانند
 * و فقط ردیف‌های لیست اسکرول می‌شوند. ارتفاع ریشه = 100dvh منفی نوار موبایل (h-14 = 56px
 * — نوار حالا fixed با ارتفاع صریح است) و پدینگ عمودی کانتینر PanelShell (زیر md
 * py-6 = 48px، از md py-10 = 80px). لیست با flex-1 باقی ارتفاع را پر می‌کند و
 * اسکرول داخلی خودش را دارد؛ مماس شدن لبهٔ آخرین ردیف با پایین لیست با snapOnMobile.
 */
export const ADMIN_MOBILE_FIXED_VIEW_CLASS =
  "max-md:h-[calc(100dvh-6.5rem)] md:max-lg:h-[calc(100dvh-8.5rem)] max-lg:overflow-hidden";

/** همان چیدمان و ارتفاع سایدبار اما بدون کارت (بوردر، پس‌زمینه، پدینگ) — برای فرم‌های تمام‌عرض تو‌در‌تو */
export const ADMIN_SIDEBAR_MATCH_BARE_STACK_CLASS =
  "flex min-h-0 w-full min-w-0 flex-col gap-2 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)]";

/** پوشش فرم جزئیات/ایجاد — همان sticky و ارتفاع سایدبار */
export const ADMIN_PANEL_FADE_OVERLAY_CLASS = `admin-panel-fade-in relative z-10 ${ADMIN_SIDEBAR_MATCH_STACK_CLASS}`;

/** محتوای داخل overlay (بدون تکرار sticky/ارتفاع) */
export const ADMIN_PANEL_INNER_FILL_CLASS =
  "flex min-h-0 min-w-0 w-full flex-1 flex-col gap-2";

/** زبان بصری مشترک پنل‌های مالی، انبار و اسناد جدید */
export const ADMIN_FINANCE_UI_CLASS = "admin-finance-ui";
