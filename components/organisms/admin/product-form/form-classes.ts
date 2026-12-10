import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";

/** توضیحات: اشغال کامل فضای باقی‌ماندهٔ تب + اسکرول‌بار بیرون از باکس
 *  (مثل ریل اسکرول جدول سفارشات — خطی، نازک، در سمت چپ در RTL).
 *  اسکرول‌بار خود textarea پنهان است؛ ریل خارجی کار اسکرول را انجام می‌دهد.
 *  روی دسکتاپ (lg) ارتفاع از flex-1 می‌آید چون پنل چسبان ارتفاع ثابت دارد؛
 * روی موبایل کف ۱۴rem می‌گذاریم (بلندتر از قبل — فرم هم ارتفاع دیوایس دارد). */
export const PRODUCT_DESCRIPTION_TEXTAREA_CLASS =
  "no-scrollbar min-h-[14rem] w-full flex-1 py-2 pe-1 text-sm leading-snug lg:min-h-0";

export const SHIPPING_TAB_CLASS =
  "flex min-h-0 flex-1 flex-col justify-between gap-4 overflow-hidden";

/** اسکرول لمسی/چرخ‌ماوس بدون نمایش نوار اسکرول */
export const SCROLL_NO_BAR_CLASS =
  "dropdown-scroll min-h-0 flex-1 overflow-y-auto lg:overscroll-contain";

export const FORM_FIELD_LABEL_CLASS =
  "block text-sm font-dana-medium text-zinc-700 dark:text-white";

export const LABEL_TO_FIELD_CLASS = "space-y-1.5";

export const SHIPPING_SCOPE_OPTION_BASE =
  "flex min-h-[42px] max-h-[68px] w-full flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border bg-white px-3 outline-none transition-all focus-visible:border-orange-300 focus-visible:ring-2 focus-visible:ring-orange-300/20 dark:bg-zinc-800";
export const SHIPPING_SCOPE_OPTION_ACTIVE =
  "border-orange-300 bg-orange-300/20 text-orange-300 dark:border-orange-300/50 dark:text-orange-200";
export const SHIPPING_SCOPE_OPTION_IDLE =
  "border-gray-200 text-zinc-500 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/20 dark:text-gray-400 dark:hover:text-orange-200";

export const PRODUCT_TAB_ACTIVE_CLASS =
  "bg-orange-300 text-zinc-800 dark:text-zinc-900";

export const PRODUCT_TAB_IDLE_CLASS =
  "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400";

export const PRODUCT_TABS = [
  {
    id: 1,
    labelKey: "admin.catalog.accordion.productName",
    mobileLabelKey: "admin.catalog.accordionMobile.productName",
  },
  {
    id: 2,
    labelKey: "admin.catalog.accordion.category",
    mobileLabelKey: "admin.catalog.accordionMobile.category",
  },
  {
    id: 3,
    labelKey: "admin.catalog.accordion.images",
    mobileLabelKey: "admin.catalog.accordionMobile.images",
  },
  {
    id: 4,
    labelKey: "admin.catalog.accordion.productVariants",
    mobileLabelKey: "admin.catalog.accordionMobile.productVariants",
  },
  {
    id: 5,
    labelKey: "admin.catalog.accordion.shipping",
    mobileLabelKey: "admin.catalog.accordionMobile.shipping",
  },
  { id: 6, labelKey: "admin.catalog.accordion.submit" },
] as const;

export const PRODUCT_TAB_TEXT = {
  previous: { fa: "قبلی", en: "Back", ar: "السابق" },
  continue: { fa: "ادامه", en: "Continue", ar: "متابعة" },
} as const;

export const SUBMIT_PRODUCT_BUTTON_CLASS = ADMIN_USER_CREATE_ACTION_BUTTON_CLASS;


export const PRODUCT_FORM_ID = "admin-product-form";

export const ADMIN_PRODUCT_PAGE_STACK_CLASS =
  "flex min-h-0 w-full flex-col gap-2 max-lg:min-h-0 " +
  // موبایل: ارتفاع فرم = ارتفاع دیوایس (هم‌تراز پنل‌های لیست) — هدر ثابت می‌ماند
  // و تب‌ها در ارتفاع باقی‌مانده جا می‌گیرند؛ دسکتاپ: چسبان با ارتفاع سایدبار
  "max-md:h-[calc(100dvh-6.5rem)] md:max-lg:h-[calc(100dvh-8.5rem)] max-lg:overflow-hidden " +
  "lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";

export const ADMIN_PRODUCT_FORM_STACK_CLASS =
  "flex min-h-0 flex-1 flex-col gap-3 w-full";

export const FORM_PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";

export const TAB_CONTENT_CLASS =
  "flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-4 py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export const SPECS_TAB_CLASS =
  "flex min-h-0 flex-1 flex-col gap-2 overflow-hidden " +
  // فشرده‌سازی فیلدهای این تب: همهٔ inputها و textareaها کم‌ارتفاع‌تر
  // شوند تا جا برای چند تنوع باز بماند (تنظیم ارتفاع فیلد خاص جدا است).
  "[&_input]:py-1.5 [&_textarea]:py-1.5";
