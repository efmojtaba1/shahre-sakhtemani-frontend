"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface ScrollAreaScrollbarRailProps {
  children: (ref: React.RefObject<HTMLDivElement | null>) => ReactNode;
  /** بازسازی ارتفاع ریل هنگام تغییر محتوا */
  contentKey?: string;
  /** کلاس اضافه روی ظرف بیرونی (مثلاً برای اشغال کردن فضای باقی‌مانده) */
  className?: string;
}

/**
 * ناحیهٔ اسکرول عمومی با ریل بیرونی — نسخهٔ div از TextareaScrollbarRail:
 * نوار اسکرول خود ناحیه پنهان می‌ماند (کلاس no-scrollbar را خود فرزند
 * می‌گیرد) و یک ریل نازک در سمت چپ (در RTL) کار اسکرول را انجام می‌دهد.
 */
export function ScrollAreaScrollbarRail({
  children,
  contentKey,
  className = "",
}: ScrollAreaScrollbarRailProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef(false);

  /** ارتفاع اسپیسر ریل = ارتفاع واقعی محتوا (scrollHeight) */
  function syncSpacer() {
    const content = contentRef.current;
    const spacer = spacerRef.current;
    if (!content || !spacer) return;
    const next = `${content.scrollHeight}px`;
    if (spacer.style.height !== next) spacer.style.height = next;
  }

  function syncFromContent() {
    if (syncingRef.current) return;
    syncingRef.current = true;
    syncSpacer();
    const content = contentRef.current;
    const rail = railRef.current;
    if (content && rail) {
      const max = content.scrollHeight - content.clientHeight;
      rail.scrollTop = max > 0 ? content.scrollTop : 0;
    }
    syncingRef.current = false;
  }

  function syncFromRail() {
    if (syncingRef.current) return;
    syncingRef.current = true;
    const content = contentRef.current;
    const rail = railRef.current;
    if (content && rail) {
      const max = content.scrollHeight - content.clientHeight;
      content.scrollTop = max > 0 ? rail.scrollTop : 0;
    }
    syncingRef.current = false;
  }

  useEffect(() => {
    syncSpacer();
    syncFromContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentKey]);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    let frame = 0;
    const scheduleSync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(syncSpacer);
    };
    const observer = new ResizeObserver(scheduleSync);
    observer.observe(content);
    const inner = content.firstElementChild as HTMLElement | null;
    if (inner) observer.observe(inner);
    // تغییر محتوا (تایپ، درج تصویر/جدول) بدون تغییر اندازهٔ ظرف اسکرول
    const mutations = new MutationObserver(scheduleSync);
    mutations.observe(content, { subtree: true, childList: true, characterData: true });
    content.addEventListener("scroll", syncFromContent, { passive: true });
    window.addEventListener("resize", scheduleSync);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mutations.disconnect();
      content.removeEventListener("scroll", syncFromContent);
      window.removeEventListener("resize", scheduleSync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`flex min-h-0 items-stretch gap-1 ${className}`}>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {children(contentRef)}
      </div>
      <div
        className="admin-list-scrollbar-rail-outer group hidden w-[15px] shrink-0 flex-col items-center self-stretch overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10 lg:flex"
        aria-hidden
      >
        <div
          ref={railRef}
          onScroll={syncFromRail}
          className="admin-list-scrollbar-rail min-h-0 w-[9px] flex-1 overflow-y-auto overflow-x-hidden lg:overscroll-contain"
        >
          <div ref={spacerRef} className="w-px shrink-0" aria-hidden />
        </div>
      </div>
    </div>
  );
}
