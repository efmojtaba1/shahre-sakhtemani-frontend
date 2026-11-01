/** ارتفاع و چیدمان پنل لیست ادمین هم‌تراز با سایدبار داشبورد */
export const ADMIN_SIDEBAR_MATCH_STACK_CLASS =
  "flex min-h-0 w-full min-w-0 flex-col gap-2 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

/**
 * نمای زیر lg صفحه‌های فهرست ادمین: نوار موبایل، عنوان لیست و باکس سرچ ثابت می‌مانند
 * و فقط ردیف‌های لیست اسکرول می‌شوند. ارتفاع ریشه = 100dvh منهای نوار موبایل و
 * پدینگ عمودی کانتینر PanelShell. اندازه‌گیری واقعی (repro مرورگری): نوار موبایل
 * دقیقاً 58px است (py-3 منهای 12px + دکمهٔ 32px + بوردر 2px)؛ پدینگ کانتینر زیر md
 * py-6 = 48px و از md py-10 = 80px. لیست با flex-1 باقی ارتفاع را پر می‌کند و
 * اسکرول داخلی خودش را دارد. اگر نوار موبایل تغییر کرد، این دو عدد باید به‌روز شود.
 */
export const ADMIN_MOBILE_FIXED_VIEW_CLASS =
  "max-md:h-[calc(100dvh-106px)] md:max-lg:h-[calc(100dvh-138px)] max-lg:overflow-hidden";

/** پوشش فرم جزئیات/ایجاد — همان sticky و ارتفاع سایدبار */
export const ADMIN_PANEL_FADE_OVERLAY_CLASS = `admin-panel-fade-in relative z-10 ${ADMIN_SIDEBAR_MATCH_STACK_CLASS}`;

/** محتوای داخل overlay (بدون تکرار sticky/ارتفاع) */
export const ADMIN_PANEL_INNER_FILL_CLASS =
  "flex min-h-0 min-w-0 w-full flex-1 flex-col gap-2";

/** زبان بصری مشترک پنل‌های مالی، انبار و اسناد جدید */
export const ADMIN_FINANCE_UI_CLASS = "admin-finance-ui";
