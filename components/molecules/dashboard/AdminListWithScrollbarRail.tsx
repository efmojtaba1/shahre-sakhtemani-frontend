"use client";

import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const LIST_RING_CLASS =
  "flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-100 dark:border-white/10";


function clearRowSnap(scroller: HTMLDivElement) {
  scroller.classList.remove("admin-list-rows-snapped");
  scroller.style.removeProperty("--admin-list-row-height");
  scroller.style.removeProperty("--admin-list-header-height");
}

/**
 * ارتفاع بصری طبیعی یک ردیف.
 * برای محاسبه از فاصلهٔ بین لبهٔ بالایی اولین ردیف تا لبهٔ بالایی ردیف
 * بعدی استفاده می‌شود تا borderها (حتی در border-collapse) و سایر
 * جزئیات رندر به طور کامل لحاظ شوند.
 */
function measureNaturalRowHeight(
  tbody: HTMLTableSectionElement,
  rowSelector = "tbody tr"
): number {
  const rows = Array.from(tbody.querySelectorAll(rowSelector)) as HTMLTableRowElement[];
  if (rows.length === 0) return 0;

  // ارتفاع بصری = فاصلهٔ بین لبهٔ بالایی دو ردیف متوالی. این روش شامل
  // borderها (حتی در border-collapse) و سایر جزئیات رندر می‌شود.
  // delta بین دو ردیف متوالی ترجیح داده می‌شود؛ rect.height در
  // border-collapse ممکن است borderها را حساب نکند.
  // همهٔ ردیف‌ها اندازه‌گیری می‌شوند، نه فقط چند ردیف اول: ردیفی که محتوای
  // بیشتری دارد (مثلا ستون عملیات چند دکمه‌ای) بلندتر است و اگر ارتفاع snap
  // از ردیف‌های اول گرفته شود، همان ردیف بریده و «نصفه» دیده می‌شود.
  const heights: number[] = [];
  const limit = Math.min(rows.length, 500);
  for (let i = 0; i < limit; i++) {
    const rect = rows[i].getBoundingClientRect();
    if (i + 1 < rows.length) {
      const next = rows[i + 1].getBoundingClientRect();
      const delta = next.top - rect.top;
      if (delta > 0) {
        heights.push(delta);
        continue;
      }
    }
    heights.push(rect.height);
  }
  // در صورت وجود delta معتبر، از max استفاده می‌شود؛ در غیر این صورت
  // rect.height آخرین ردیف معیار است.
  return Math.max(...heights);
}

function snapTableRowHeights(
  scroller: HTMLDivElement,
  rowSelector = "tbody tr"
) {
  const table = scroller.querySelector("table");
  if (!table) {
    clearRowSnap(scroller);
    return;
  }

  const thead = table.querySelector("thead");
  const tbody = table.querySelector("tbody");
  if (!tbody) return;

  const rowCount = tbody.querySelectorAll(rowSelector).length;

  // snap موقتا برداشته می‌شود تا اندازه‌گیری روی ارتفاع طبیعی انجام شود؛
  // وگرنه rect ردیف‌ها همان ارتفاع snapped قبلی را برمی‌گرداند و محاسبه
  // خودش را تغذیه می‌کند (مثلا بعد از تغییر سایز پنجره یا تغییر ستون‌ها).
  const prevRowHeight = scroller.style.getPropertyValue("--admin-list-row-height");
  const prevHeaderHeight = scroller.style.getPropertyValue(
    "--admin-list-header-height"
  );
  clearRowSnap(scroller);

  const restorePrevSnap = () => {
    if (!prevRowHeight) return;
    scroller.style.setProperty("--admin-list-row-height", prevRowHeight);
    if (prevHeaderHeight) {
      scroller.style.setProperty("--admin-list-header-height", prevHeaderHeight);
    }
    scroller.classList.add("admin-list-rows-snapped");
  };

  if (rowCount === 0) return;

  const naturalRowHeight = measureNaturalRowHeight(tbody, rowSelector);
  const viewportHeight = scroller.clientHeight;
  const headerHeight = thead ? thead.getBoundingClientRect().height : 0;

  if (viewportHeight <= 0 || naturalRowHeight <= 0) {
    restorePrevSnap();
    return;
  }

  const bodyHeight = viewportHeight - headerHeight;
  if (bodyHeight <= 0) {
    restorePrevSnap();
    return;
  }

  const fullRowCount = Math.max(1, Math.floor(bodyHeight / naturalRowHeight));

  // همهٔ ردیف‌ها در viewport جا می‌شوند: ارتفاع‌ها طبیعی می‌مانند و هیچ ردیفی
  // کشیده یا بریده نمی‌شود (حالت «لیست کوتاه» هم مثل بقیه حالت‌ها).
  if (rowCount <= fullRowCount) return;

  // ردیف‌ها دقیقا تا لبهٔ پایین فرم کشیده می‌شوند تا هیچ ردیف «نصفه» دیده
  // نشود: با ارتفاع طبیعی، باقی‌ماندهٔ viewport همیشه یک تکه از ردیف بعدی را
  // نشان می‌داد (در فاکتورهای صادرشده هم همین اتفاق می‌افتاد). حالتِ «همهٔ
  // ردیف‌ها جا می‌شوند» بالا برگشت می‌کند، پس فرم‌های کم‌ردیف دیگر بی‌دلیل
  // کشیده نمی‌شوند و تفاوت ارتفاع بین فرم‌ها از این هم کمتر است.
  // سقف احتیاطی: در قاب‌های خیلی کوتاه کشش بی‌نهایت بی‌معناست.
  const MAX_ROW_STRETCH_RATIO = 1.5;
  const targetRowHeight = bodyHeight / fullRowCount;
  const snappedRowHeight =
    targetRowHeight <= naturalRowHeight * MAX_ROW_STRETCH_RATIO
      ? targetRowHeight
      : naturalRowHeight;

  scroller.style.setProperty("--admin-list-row-height", `${snappedRowHeight}px`);
  scroller.style.setProperty("--admin-list-header-height", `${headerHeight}px`);
  scroller.classList.add("admin-list-rows-snapped");
}

interface AdminListWithScrollbarRailProps {
  children: ReactNode;
  /** برای به‌روزرسانی ارتفاع ریل هنگام تغییر داده یا فیلتر */
  contentKey: string;
  /** کلاس اضافه روی رینگ لیست (مثلاً فاصله داخلی از حاشیه) */
  listRingClassName?: string;
  /** اسکرول به انتهای محتوا — مناسب گفتگو/تیکت */
  scrollToEnd?: boolean;
  /**
   * قفل کردن ارتفاع ردیف‌ها برای جا گرفتن دقیق N ردیف کامل در viewport.
   * فقط برای جداول ساده با ردیف‌های هم‌ارتفاع (مثلاً کاربران، سفارش‌ها).
   * برای جداول درختی (دسته‌بندی‌ها) که ارتفاع ردیف‌ها متفاوت است،
   * باید false باشد وگرنه ردیفِ والدِ بازشده باعث می‌شود ارتفاع همهٔ
   * ردیف‌ها بزرگ‌تر از حد طبیعی در نظر گرفته شود و یک اسکرول‌بار اضافه
   * ظاهر شود.
   */
  snapRows?: boolean;
  /**
   * اجرای snap ردیف‌ها در ویو موبایل/تبلت (زیر lg). پیش‌فرض فقط دسکتاپ.
   * برای صفحه‌هایی که در موبایل نوار/عنوان/سرچ ثابت دارند و فقط ردیف‌ها
   * اسکرول می‌شوند (تگ/برند/ویژگی/دسته‌بندی) فعال می‌شود تا لبهٔ آخرین
   * ردیفِ قابل‌مشاهده با لبهٔ پایینی لیست مماس شود.
   */
  snapOnMobile?: boolean;
  /**
   * انتخابگر ردیف‌هایی که باید ارتفاع آن‌ها snap شود. برای جداولی که
   * ردیف‌های متغیرالارتفاع (مثل دسته‌بندی درختی) دارند، فقط ردیف‌های
   * هم‌ارتفاع را انتخاب می‌کند.
   */
  rowSelector?: string;
  /** اسکرول افقی داخل ناحیهٔ لیست، برای جدول‌های عریض */
  scrollableX?: boolean;
  /** قرار دادن ریل اسکرول داخل لبهٔ قاب لیست */
  railInside?: boolean;
}

/**
 * لیست ادمین با رینگ جدول و ریل اسکرول جدا (هم‌تراز با سایدبار)
 */
export function AdminListWithScrollbarRail({
  children,
  contentKey,
  listRingClassName = "",
  scrollToEnd = false,
  snapRows = true,
  snapOnMobile = false,
  rowSelector = "tbody tr",
  scrollableX = false,
  railInside = false,
}: AdminListWithScrollbarRailProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [spacerHeight, setSpacerHeight] = useState(0);
  const syncingRef = useRef(false);
  const lastSpacerHeightRef = useRef(0);

  const updateSpacerHeight = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const nextHeight = el.scrollHeight;
    if (nextHeight === lastSpacerHeightRef.current) return;
    lastSpacerHeightRef.current = nextHeight;
    setSpacerHeight(nextHeight);
  }, []);

  const scrollContentToEnd = useCallback(() => {
    if (!scrollToEnd) return;
    const content = contentRef.current;
    const rail = railRef.current;
    if (!content) return;

    const top = Math.max(0, content.scrollHeight - content.clientHeight);
    syncingRef.current = true;
    content.scrollTop = top;
    if (rail) rail.scrollTop = top;
    syncingRef.current = false;
  }, [scrollToEnd]);

  const syncRowHeights = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;

    if (
      !snapRows ||
      (!snapOnMobile && !window.matchMedia("(min-width: 1024px)").matches)
    ) {
      clearRowSnap(el);
      updateSpacerHeight();
      scrollContentToEnd();
      return;
    }

    snapTableRowHeights(el, rowSelector);
    updateSpacerHeight();
    scrollContentToEnd();
  }, [scrollContentToEnd, updateSpacerHeight, snapRows, snapOnMobile, rowSelector]);

  useLayoutEffect(() => {
    // پاک کردن snap قبل از اندازه‌گیری مجدد؛ در غیر این صورت
    // getBoundingClientRect روی ردیف‌های snapped، ارتفاع snapped را
    // برمی‌گرداند و naturalRowHeight اشتباه محاسبه می‌شود.
    if (contentRef.current) clearRowSnap(contentRef.current);
    lastSpacerHeightRef.current = 0;
    syncRowHeights();

    const el = contentRef.current;
    if (!el) return;

    const observer = new ResizeObserver(syncRowHeights);
    observer.observe(el);

    // محتوای درختی (دسته‌بندی‌ها): expand/collapse زیرمجموعه‌ها ارتفاع
    // اسکرول را تغییر می‌دهد، اما چون اندازهٔ خود اسکرولر ثابت است
    // ResizeObserver بالا شلیک نمی‌کند. به اولین فرزند هم گوش می‌دهیم.
    const inner = el.firstElementChild as HTMLElement | null;
    if (inner) observer.observe(inner);

    const frame = requestAnimationFrame(() => {
      syncRowHeights();
    });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [contentKey, syncRowHeights]);

  const syncFromContent = () => {
    if (syncingRef.current) return;
    const content = contentRef.current;
    const rail = railRef.current;
    if (!content || !rail) return;
    syncingRef.current = true;
    rail.scrollTop = content.scrollTop;
    syncingRef.current = false;
  };

  const syncFromRail = () => {
    if (syncingRef.current) return;
    const content = contentRef.current;
    const rail = railRef.current;
    if (!content || !rail) return;
    syncingRef.current = true;
    content.scrollTop = rail.scrollTop;
    syncingRef.current = false;
  };

  return (
    <div className={`min-h-0 min-w-0 flex-1 ${railInside ? "relative flex" : "flex items-stretch gap-1 lg:gap-1.5"}`}>
      <div className={`${LIST_RING_CLASS} min-w-0 ${railInside ? "w-full" : ""} ${listRingClassName}`.trim()}>
        <div
          ref={contentRef}
          onScroll={syncFromContent}
          className={`admin-list-scroller-hidden min-h-0 flex-1 flex flex-col overflow-y-auto rounded-2xl lg:overscroll-contain ${scrollableX ? "overflow-x-auto" : "overflow-x-hidden"} ${railInside ? "pe-4" : ""}`}
        >
          {children}
        </div>
      </div>
      <div
        className={`admin-list-scrollbar-rail-outer group hidden min-h-0 w-[15px] shrink-0 flex-col items-center overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10 lg:flex ${railInside ? "absolute inset-y-0 end-0 z-30 self-stretch bg-white/80 dark:bg-zinc-900/80" : "self-stretch"}`}
        aria-hidden
      >
        <div
          ref={railRef}
          onScroll={syncFromRail}
          className="admin-list-scrollbar-rail min-h-0 w-[9px] flex-1 overflow-y-auto overflow-x-hidden lg:overscroll-contain"
        >
          <div
            className="w-px shrink-0"
            style={{ height: spacerHeight }}
            aria-hidden
          />
        </div>
      </div>
    </div>
  );
}
