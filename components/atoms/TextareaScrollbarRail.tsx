"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface TextareaScrollbarRailProps {
  children: (ref: React.RefObject<HTMLTextAreaElement | null>) => ReactNode;
  /** بازسازی ارتفاع ریل هنگام تغییر محتوا (مقدار متن فیلد) */
  contentKey?: string;
  /** کلاس اضافه روی ظرف بیرونی (مثلاً برای اشغال کردن فضای باقی‌مانده) */
  className?: string;
}

/**
 * ریل اسکرول خطی بیرون از باکس — مثل ریل جدول سفارشات
 * (admin-list-scrollbar-rail): اسکرول‌بار داخلی textarea پنهان است و یک
 * ریل نازک در سمت چپ (در RTL) کار اسکرول را انجام می‌دهد.
 *
 * ریل دقیقاً هم‌تراز با خود عنصر textarea قرار می‌گیرد (نه کل فیلد
 * شامل برچسب و خطا) تا با خطوط متن منطبق باشد.
 */
export function TextareaScrollbarRail({
  children,
  contentKey,
  className = "",
}: TextareaScrollbarRailProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const syncingRef = useRef(false);

  /** هم‌تراز کردن ریل با عنصر textarea: فاصله از بالا + ارتفاع */
  function syncRailGeometry() {
    const textarea = textareaRef.current;
    const content = contentRef.current;
    const outer = outerRef.current;
    if (!textarea || !content || !outer) return;
    const tr = textarea.getBoundingClientRect();
    const cr = content.getBoundingClientRect();
    outer.style.marginTop = `${Math.max(tr.top - cr.top, 0)}px`;
    outer.style.height = `${textarea.clientHeight}px`;
  }

  function syncRailSpacer() {
    const textarea = textareaRef.current;
    const spacer = spacerRef.current;
    if (!textarea || !spacer) return;
    const max = textarea.scrollHeight - textarea.clientHeight;
    spacer.style.height = `${textarea.clientHeight + Math.max(max, 0)}px`;
  }

  function syncFromContent() {
    if (syncingRef.current) return;
    syncingRef.current = true;
    const textarea = textareaRef.current;
    const rail = railRef.current;
    if (textarea && rail) {
      const max = textarea.scrollHeight - textarea.clientHeight;
      rail.scrollTop = max > 0 ? textarea.scrollTop : 0;
    }
    syncingRef.current = false;
  }

  function syncFromRail() {
    if (syncingRef.current) return;
    syncingRef.current = true;
    const textarea = textareaRef.current;
    const rail = railRef.current;
    if (textarea && rail) {
      const max = textarea.scrollHeight - textarea.clientHeight;
      textarea.scrollTop = max > 0 ? rail.scrollTop : 0;
    }
    syncingRef.current = false;
  }

  useEffect(() => {
    syncRailGeometry();
    syncRailSpacer();
    syncFromContent();
  }, [contentKey]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const observer = new ResizeObserver(() => {
      syncRailGeometry();
      syncRailSpacer();
      syncFromContent();
    });
    observer.observe(textarea);
    textarea.addEventListener("scroll", syncFromContent);
    window.addEventListener("resize", syncRailGeometry);
    return () => {
      observer.disconnect();
      textarea.removeEventListener("scroll", syncFromContent);
      window.removeEventListener("resize", syncRailGeometry);
    };
  }, []);

  return (
    <div className={`flex min-h-0 items-stretch gap-1 ${className}`}>
      <div ref={contentRef} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {children(textareaRef)}
      </div>
      <div
        ref={outerRef}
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
