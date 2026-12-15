/**
 * استایل مشترک همهٔ لیست‌های بازشونده (dropdown) پنل ادمین و فرم‌ها.
 *
 * مرجع: لیست استان/شهر در فرم ویرایش کاربر (SearchableSelect combobox) که
 * استایل پسندیدهٔ کاربر است: گوشه‌های گرد (rounded-xl)، حاشیهٔ نازک، سایه،
 * آیتم‌های cursor-pointer با بک‌گراند هاور و اسکرول بدون نوار.
 *
 * قانون پروژه: هر لیست بازشوندهٔ جدید باید از همین توکن‌ها استفاده کند و
 * استایل دستی جدا ننویسد.
 */

/** پوستهٔ لیست (کادر گرد + حاشیه + بک‌گراند + سایه) بدون موقعیت‌دهی و اسکرول */
export const DROPDOWN_MENU_SHELL_CLASS =
  "rounded-xl border border-gray-200 bg-white shadow-lg dark:border-white/20 dark:bg-zinc-800";

/** پایهٔ لیست ساده — اسکرول بدون نوار + پدینگ عمودی */
export const DROPDOWN_MENU_BASE_CLASS = `dropdown-scroll overflow-y-auto ${DROPDOWN_MENU_SHELL_CLASS} py-1`;

/** لیست پاپ‌اور (پورتال / position: fixed) */
export const DROPDOWN_MENU_CLASS = `fixed z-[200] ${DROPDOWN_MENU_BASE_CLASS}`;

/** چیدمان مشترک آیتم‌ها */
const ITEM_LAYOUT = "cursor-pointer px-4 py-2 text-sm font-dana transition-colors";

/** آیتم عادی لیست */
export const DROPDOWN_ITEM_CLASS = `${ITEM_LAYOUT} text-zinc-700 hover:bg-gray-50 dark:text-white dark:hover:bg-zinc-700`;

/** آیتم هاور/هایلایت‌شده (ماوس یا کیبورد) */
export const DROPDOWN_ITEM_ACTIVE_CLASS = `${ITEM_LAYOUT} bg-orange-100 text-zinc-800 dark:bg-orange-900/30 dark:text-white`;

/** آیتم انتخاب‌شده‌ای که در حال حاضر هایلایت نیست */
export const DROPDOWN_ITEM_SELECTED_CLASS = `${ITEM_LAYOUT} font-dana-medium text-orange-600 hover:bg-gray-50 dark:text-orange-300 dark:hover:bg-zinc-700`;

/** پیام خالی بودن لیست */
export const DROPDOWN_EMPTY_CLASS =
  "px-4 py-2 text-sm font-dana text-gray-500 dark:text-gray-300";
