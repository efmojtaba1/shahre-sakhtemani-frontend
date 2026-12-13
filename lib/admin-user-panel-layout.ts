import {
  ADMIN_PANEL_INNER_FILL_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";

/** پنل تکی (صفحه بدون overlay والد) — هم‌تراز با سایدبار */
export const ADMIN_USER_PAGE_STACK_CLASS = ADMIN_SIDEBAR_MATCH_STACK_CLASS;

/** داخل overlay لیست کاربران/تأمین‌کنندگان */
export const ADMIN_USER_FORM_FILL_CLASS = ADMIN_PANEL_INNER_FILL_CLASS;
export const ADMIN_USER_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";

export const ADMIN_USER_PANEL_INNER_CLASS = "flex min-h-0 flex-1 flex-col p-4 sm:p-5";

/** فرم ایجاد — فیلدها فشرده؛ دکمه ثبت بلافاصله زیر آخرین فیلد */
export const ADMIN_USER_CREATE_INNER_CLASS =
  "flex min-h-0 flex-1 flex-col justify-start gap-2 overflow-hidden p-3 sm:p-4";

export const ADMIN_USER_DIVIDER_CLASS = "border-gray-100 dark:border-white/10";

export const ADMIN_USER_SECONDARY_ACTION_CLASS =
  "admin-btn-text-trim inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-orange-300/40 px-3 py-2 text-sm font-dana text-orange-300 transition-all hover:border-orange-300/55 hover:text-orange-400 dark:border-orange-300/25 dark:text-orange-200 dark:hover:text-orange-100";

/** دکمه تمام‌عرض فرم ایجاد — آپلود مدرک و ثبت (هاور مثل آیتم فعال سایدبار) */
export const ADMIN_USER_CREATE_ACTION_BUTTON_CLASS = `${ADMIN_USER_SECONDARY_ACTION_CLASS.replace(
  "inline-flex shrink-0",
  "flex w-full"
)} min-h-[38px] justify-center py-2 hover:bg-orange-300/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`;

export const ADMIN_USER_SCROLL_BODY_CLASS =
  "scroll-linear flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto lg:overscroll-contain";

/** بدنه فرم ایجاد — فشرده (ثبت همکار و…) */
export const ADMIN_USER_CREATE_BODY_CLASS =
  "flex shrink-0 flex-col gap-2";

/**
 * بدنه فرم ایجاد کاربر — فشرده و بدون اسکرول در حالت عادی.
 *
 * ارتفاع پنل ایجاد ثابت است (هم‌تراز سایدبار ≈ ۵۱۶px). با آدرسِ ارتفاع‌ثابت و
 * ردیف‌های فشرده، مجموع ارتفاع محتوا برای همهٔ نقش‌ها (مشتری، مدیر، فروشنده با
 * ۳ دکمهٔ مدرک، پیک با ۴ دکمه) داخل همین ارتفاع جا می‌شود و دکمهٔ ثبت کامل
 * دیده می‌شود. `overflow-y-auto` به‌عنوان تور ایمنی می‌ماند تا در پنجرهٔ بسیار
 * کوتاه، محتوا به‌جای بریده‌شدن اسکرول شود؛ `no-scrollbar` نوار اسکرول را پنهان
 * می‌کند (اسکرول با چرخ ماوس/لمس کار می‌کند) تا فرم در هیچ ارتفاعی نوار نشان
 * ندهد.
 */
export const ADMIN_USER_CREATE_USER_BODY_CLASS =
  "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto no-scrollbar";

/** حاشیه/رینگ فوکوس هماهنگ با سایر فیلدهای boxed ادمین */
export const ADMIN_USER_CREATE_FIELD_BORDER_CLASS =
  "border-gray-200 dark:border-white/20 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20";

export const ADMIN_USER_CREATE_GRID_3_CLASS =
  "grid shrink-0 items-stretch gap-2 sm:grid-cols-3";

/** نام تمام‌عرض موبایل؛ موبایل و کد ملی در یک ردیف */
export const ADMIN_SUPPLIER_IDENTITY_GRID_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-2 sm:grid-cols-3";

export const ADMIN_SUPPLIER_IDENTITY_NAME_CELL_CLASS =
  "col-span-2 min-w-0 sm:col-span-1";

export const ADMIN_SUPPLIER_IDENTITY_HALF_CELL_CLASS = "min-w-0";

export const ADMIN_USER_GRID_ROW_2_CLASS =
  "grid shrink-0 items-stretch gap-2 sm:grid-cols-2";

export const ADMIN_USER_ADDRESS_TEXTAREA_CLASS =
  "w-full min-h-0 max-h-[4.75rem] flex-1 resize-none rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

export const ADMIN_USER_CREATE_ADDRESS_CLASS =
  "h-20 w-full shrink-0 resize-none rounded-xl border border-gray-200 px-3 py-2.5 text-sm leading-snug font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

/**
 * آدرس فرم ایجاد کاربر — ارتفاع ثابت و فشرده.
 *
 * قبلاً `flex-1` بود و هرچه فضای باقی‌ماندهٔ پنل را می‌بلعید. ارتفاع پنل ایجاد
 * کاربر ثابت است (هم‌تراز سایدبار)، بنابراین برای نقش‌هایی که ردیف مدارک
 * دارند (فروشنده/تامین‌کننده ۳ دکمه، پیک ۴ دکمه) آدرس فضای دکمه‌ها را می‌گرفت
 * و دکمهٔ ثبت یا از پایین بیرون می‌زد یا فرم اسکرول می‌خورد. ارتفاع ثابت
 * می‌کند مجموع ارتفاع فرم قابل پیش‌بینی تا دکمه‌ها در همهٔ نقش‌ها کامل دیده شوند.
 */
export const ADMIN_USER_CREATE_USER_ADDRESS_CLASS =
  "h-16 w-full shrink-0 resize-none rounded-xl border border-gray-200 px-3 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";
