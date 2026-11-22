"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * کلاس‌های مشترک ویرایشگر «تصویر اصلی + سایر تصاویر».
 * هم فرم مقاله و هم فرم محصول از همین ثابت‌ها استفاده می‌کنند تا اندازه و
 * ظاهر پیش‌نمایش در هر دو فرم دقیقاً یکی بماند.
 *
 * چیدمان RTL: فرزند اول (تصویر اصلی) سمت راست، فرزند دوم (سایر تصاویر) سمت چپ.
 */
export const ADMIN_IMAGE_PAIR_ROW_CLASS =
  "flex min-h-0 flex-1 flex-col gap-3 overflow-hidden lg:flex-row";

export const ADMIN_IMAGE_HALF_CLASS =
  "group relative flex min-h-0 min-w-0 flex-1 cursor-pointer flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10 max-lg:aspect-square max-lg:flex-none max-lg:w-full";

export const ADMIN_IMAGE_GALLERY_BOX_CLASS =
  "flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-hidden rounded-2xl border border-gray-100 p-2 dark:border-white/10";

export const ADMIN_IMAGE_CAPTION_INPUT_CLASS =
  "w-full cursor-text bg-transparent text-center text-[11px] font-dana text-white outline-none placeholder:text-white/60 disabled:opacity-40";

export const ADMIN_IMAGE_CAPTION_BAR_CLASS =
  "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 pb-1.5 pt-7";

export const ADMIN_ADD_CIRCLE_CLASS =
  "flex h-12 w-12 items-center justify-center rounded-full border border-gray-200 text-zinc-500 transition-all hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-400 dark:hover:text-orange-200 cursor-pointer";

export const ADMIN_THUMB_CLASS =
  "group relative aspect-square min-h-0 w-full cursor-pointer overflow-hidden rounded-xl bg-gray-100 ring-1 ring-black/5 dark:bg-white/5 dark:ring-white/10";

export const ADMIN_THUMB_ARROW_CLASS =
  "absolute top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white opacity-0 backdrop-blur-sm transition-opacity hover:bg-black/65 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 disabled:pointer-events-none disabled:opacity-0";

/**
 * بج «تصویر اصلی» روی کادر تصویر.
 *
 * چرا پدینگ پایین ۲.۵px؟ خط‌جعبهٔ متن (line box) متقارن است، ولی جوهر
 * واقعی حروف فارسی در آن متقارن نیست: فاصلهٔ بالای جوهر تا لبهٔ خط‌جعبه
 * بیشتر از فاصلهٔ پایین آن است. نتیجه این بود که متن با وجود `items-center`
 * حدود ۲px پایین‌تر از مرکز بج دیده می‌شد.
 *
 * با اندازه‌گیری پیکسلی روی رندر واقعی (dpr 1 و 2) پدینگ پایین ۲.۵px
 * اختلاف را به ۰.۲px رساند — یعنی عملاً مرکز دقیق. ارتفاع بج ثابت ۱۹px
 * می‌ماند تا تغییر نکند.
 */
export const ADMIN_IMAGE_MAIN_BADGE_CLASS =
  "pointer-events-none absolute right-2 top-2 inline-flex h-[19px] items-center justify-center rounded-full bg-orange-300 px-2 pb-[2.5px] text-[10px] leading-none font-dana-medium text-zinc-900 shadow-sm";

/**
 * دکمهٔ حذف گرد روی تصویر اصلی/شاخص — دقیقاً همان دکمهٔ حذف تامبنیل‌های گالری.
 * با هاور (یا فوکوس) روی کادر تصویر ظاهر می‌شود؛ در موبایل همیشه دیده می‌شود.
 */
export const ADMIN_IMAGE_DELETE_BADGE_CLASS =
  "absolute z-10 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-500/90 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 max-lg:opacity-100 disabled:pointer-events-none disabled:cursor-default disabled:opacity-40";

/** نوار عملیات روی تصویر اصلی (تعویض/حذف) */
export const ADMIN_IMAGE_OVERLAY_ACTION_CLASS =
  "cursor-pointer rounded-lg border border-white/25 bg-white/90 px-2 py-1 text-xs font-dana text-zinc-700 backdrop-blur-sm transition-opacity hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-900/90 dark:text-gray-200 dark:hover:bg-zinc-900";

/**
 * انیمیشن FLIP برای جابه‌جایی نرم آیتم‌های یک گرید.
 *
 * طرز کار: قبل از تغییر چیدمان، جای فعلی هر آیتم در `rects` ذخیره می‌شود؛
 * بعد از رندر جدید (useLayoutEffect) جای تازه اندازه‌گیری می‌شود و اگر
 * جابه‌جا شده باشد، از موقعیت قبلی به موقعیت جدید با translate انیمیت
 * می‌شود. نتیجه: آیتم‌ها «پرواز» می‌کنند به جای اینکه بپرند.
 *
 * @param refs نقشهٔ id → عنصر هر آیتم (همان refهایی که به تگ‌ها وصل شده)
 * @param signal هر مقداری که با تغییر چیدمان عوض شود (مثلاً آرایهٔ لیست)
 */
export function useFlipGrid<T extends HTMLElement>(
  refs: { current: Map<string, T> },
  signal: unknown
) {
  /** جای قبلی هر آیتم — بین رندرها نگه داشته می‌شود */
  const rects = useRef(new Map<string, { x: number; y: number }>());

  useLayoutEffect(() => {
    const map = refs.current;
    if (!map) return;
    // احترام به تنظیم کاهش حرکت سیستم‌عامل
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const next = new Map<string, { x: number; y: number }>();
    map.forEach((el, key) => {
      // مختصات چیدمان (offset) نه viewport: اسکرول گالری یا انیمیشن در حال اجرا
      // نباید باعث «جابه‌جایی کاذب» و انیمیشن الکی شود
      const pos = { x: el.offsetLeft, y: el.offsetTop };
      next.set(key, pos);

      const prev = rects.current.get(key);
      if (!prev) return;

      const dx = prev.x - pos.x;
      const dy = prev.y - pos.y;
      // جابه‌جایی واقعی نداشته — انیمیشن لازم نیست
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      el.style.zIndex = "2";
      const animation = el.animate(
        [
          { transform: `translate(${dx}px, ${dy}px) scale(1.04)` },
          { transform: "translate(0px, 0px) scale(1)" },
        ],
        { duration: 340, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
      const reset = () => {
        el.style.zIndex = "";
      };
      animation.onfinish = reset;
      animation.oncancel = reset;
    });

    rects.current = next;
  }, [refs, signal]);
}

/**
 * گرید اسکرول‌دار تصاویر کوچک (۳ ستون مربعی).
 *
 * مشکل قبلی: تامبنیل‌ها `aspect-square` با عرض = یک‌سوم باکس بودند؛ روی
 * مانیتورهای عریض عرض باکس زیاد می‌شد و در نتیجه ارتفاع تامبنیل هم بالا
 * می‌رفت — ردیف دوم (تصاویر ۴ تا ۶) از ارتفاع باکس بیرون می‌زد و نصفه
 * دیده می‌شد.
 *
 * راه‌حل: کادر اسکرول به‌عنوان container تعریف شده (`admin-thumb-fit-box`)
 * و عرض گرید به اندازه‌ای محدود می‌شود که ارتفاع دو ردیف مربعی از ارتفاع
 * کادر بیشتر نشود (`admin-thumb-fit-grid` در globals.css). نتیجه: ۶ تصویر
 * اول همیشه کامل دیده می‌شوند و بقیه اسکرول می‌خورند. تامبنیل‌ها مربع
 * می‌مانند و گرید وسط‌چین می‌شود.
 */
export function AdminScrollableGallery({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="admin-inset-scrollbar admin-thumb-fit-box min-h-0 min-w-0 flex-1 overflow-y-auto rounded-xl">
        <div className="admin-thumb-fit-grid grid min-h-max w-full grid-cols-3 content-start gap-2">
          {children}
        </div>
      </div>
    </div>
  );
}
