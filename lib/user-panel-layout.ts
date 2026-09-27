import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";

export {
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
  ADMIN_PANEL_INNER_FILL_CLASS,
} from "@/lib/admin-panel-layout";

export {
  ADMIN_USER_PAGE_STACK_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_PANEL_INNER_CLASS,
  ADMIN_USER_SCROLL_BODY_CLASS,
  ADMIN_USER_DIVIDER_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
  ADMIN_USER_GRID_ROW_2_CLASS,
} from "@/lib/admin-user-panel-layout";

/** پروفایل کاربر — همان چیدمان تب‌دار تنظیمات ادمین */
export const USER_PROFILE_PAGE_STACK_CLASS =
  "flex min-h-0 max-w-4xl w-full flex-col gap-2 max-lg:min-h-0 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

export const USER_PROFILE_FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";

export const USER_PROFILE_TAB_CONTENT_CLASS =
  "dropdown-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-3 lg:overscroll-contain";

export const USER_PROFILE_TAB_ACTIVE_CLASS =
  "bg-orange-300 text-zinc-800 dark:text-zinc-900";

export const USER_PROFILE_TAB_IDLE_CLASS =
  "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400";

export const USER_PROFILE_SUBMIT_BUTTON_CLASS =
  "w-full cursor-pointer rounded-xl bg-orange-300 text-zinc-800 transition-all hover:bg-orange-400 hover:shadow-sm dark:bg-orange-300/90 dark:text-zinc-900 dark:hover:bg-orange-400";

/** کیف پول — ارتفاع ثابت هم‌تراز با سایدبار */
export const USER_WALLET_PAGE_STACK_CLASS = ADMIN_SIDEBAR_MATCH_STACK_CLASS;

export const USER_WALLET_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";

export const USER_WALLET_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-4 overflow-hidden p-4 lg:flex-row lg:gap-5 lg:p-5";

export const USER_WALLET_TX_LIST_CLASS =
  "dropdown-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pe-1 lg:overscroll-contain";
