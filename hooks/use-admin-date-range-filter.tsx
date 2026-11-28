"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/atoms/Icon";
import { AdminMd3DateRangePicker } from "@/components/molecules/admin/AdminMd3DateRangePicker";
import { useLocale } from "@/components/providers/LocaleProvider";

/**
 * چرخهٔ کامل آیکون تقویم در نوار جستجو: باز/بسته شدن پاپاور، موقعیتدهی،
 * بستن با Escape/کلیک بیرون و اعمال بازه. الگوی پیادهدشده در فاکتورهای صادرشده
 *也正是 همان است — این هوک آن را قابلاستفاده در سفارشات و مرسولات میکند.
 */
export function useAdminDateRangeFilter(
  panelRootRef: RefObject<HTMLDivElement | null>,
  labels: { title: string; prompt: string }
) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [appliedFrom, setAppliedFrom] = useState("");
  const [appliedTo, setAppliedTo] = useState("");
  const [popoverStyle, setPopoverStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const [buttonRef, setButtonRef] = useState<HTMLButtonElement | null>(null);
  const [popoverRef, setPopoverRef] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (popoverRef?.contains(target)) return;
      if (buttonRef?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onDocMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onDocMouseDown);
    };
  }, [open, popoverRef, buttonRef]);

  const [prevOpen, setPrevOpen] = useState(false);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setPopoverStyle(null);
  }

  useLayoutEffect(() => {
    if (!open) return;
    const rect = buttonRef?.getBoundingClientRect();
    if (!rect) return;
    const width = 300;
    const estimatedHeight = 400;
    const rootRect = panelRootRef.current?.getBoundingClientRect();
    let left = rootRect
      ? rootRect.left + rootRect.width / 2 - width / 2
      : rect.left + rect.width / 2 - width / 2;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    let top = rect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - estimatedHeight - 6);
    }
    setPopoverStyle({ top, left, width });
  }, [open, buttonRef, panelRootRef]);

  const active = Boolean(appliedFrom || appliedTo);

  function matchesDate(iso?: string): boolean {
    if (!appliedFrom && !appliedTo) return true;
    if (!iso) return false;
    const day = iso.slice(0, 10);
    if (appliedFrom && day < appliedFrom) return false;
    if (appliedTo && day > appliedTo) return false;
    return true;
  }

  const calendarButton = (
    <button
      ref={setButtonRef}
      type="button"
      aria-expanded={open}
      aria-label={labels.title}
      title={labels.title}
      onClick={() => setOpen((value) => !value)}
      className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${
        active
          ? "text-orange-400 dark:text-orange-300"
          : "text-gray-400 hover:bg-gray-100 hover:text-orange-400 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300"
      }`}
    >
      <Icon name="calendar" className="h-4 w-4" />
    </button>
  );

  const calendarPopover =
    open && popoverStyle && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={setPopoverRef}
            className="fixed z-[200]"
            style={{
              top: popoverStyle.top,
              left: popoverStyle.left,
              width: popoverStyle.width,
            }}
          >
            <AdminMd3DateRangePicker
              locale={locale}
              promptLabel={labels.prompt}
              onApply={(fromIso, toIso) => {
                setAppliedFrom(fromIso);
                setAppliedTo(toIso);
                setOpen(false);
              }}
              onClear={() => {
                setAppliedFrom("");
                setAppliedTo("");
                setOpen(false);
              }}
              onCancel={() => setOpen(false)}
            />
          </div>,
          document.body
        )
      : null;

  return {
    active,
    matchesDate,
    calendarButton,
    calendarPopover,
    rangeKey: `${appliedFrom}-${appliedTo}`,
  };
}
