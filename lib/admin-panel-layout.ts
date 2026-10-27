/** ارتفاع و چیدمان پنل لیست ادمین هم‌تراز با سایدبار داشبورد */
export const ADMIN_SIDEBAR_MATCH_STACK_CLASS =
  "flex min-h-0 w-full min-w-0 flex-col gap-2 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

/** پوشش فرم جزئیات/ایجاد — همان sticky و ارتفاع سایدبار */
export const ADMIN_PANEL_FADE_OVERLAY_CLASS = `admin-panel-fade-in relative z-10 ${ADMIN_SIDEBAR_MATCH_STACK_CLASS}`;

/** محتوای داخل overlay (بدون تکرار sticky/ارتفاع) */
export const ADMIN_PANEL_INNER_FILL_CLASS =
  "flex min-h-0 min-w-0 w-full flex-1 flex-col gap-2";

/** زبان بصری مشترک پنل‌های مالی، انبار و اسناد جدید */
export const ADMIN_FINANCE_UI_CLASS = "admin-finance-ui";
