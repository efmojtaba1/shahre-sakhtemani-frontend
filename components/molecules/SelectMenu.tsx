"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  DROPDOWN_ITEM_ACTIVE_CLASS,
  DROPDOWN_ITEM_CLASS,
  DROPDOWN_ITEM_SELECTED_CLASS,
  DROPDOWN_MENU_BASE_CLASS,
} from "@/lib/dropdown-menu-styles";

export interface SelectMenuOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

interface SelectMenuProps {
  /** شناسهٔ تریگر — برای اتصال label با htmlFor */
  id?: string;
  value: string;
  options: SelectMenuOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  disabled?: boolean;
  /** متن داخل تریگر وقتی هیچ گزینه‌ای انتخاب نشده است */
  placeholder?: string;
  /** کلاس تریگر — همان کلاس select بومی قبلی */
  className?: string;
  /** کلاس اضافهٔ لیست بازشونده */
  listClassName?: string;
  /**
   * جهت باز شدن لیست. auto (پیش فرض): اگر پایین جای کافی نباشد به بالا باز می شود.
   * top: همیشه به سمت بالا (مثل بخش جمع بندی پایین صفحه).
   */
  placement?: "auto" | "top" | "bottom";
  /** حداقل عرض لیست بازشونده (px) — وقتی تریگر باریک است تا گزینه‌ها بریده نشوند */
  listMinWidth?: number;
  /** متن تریگر وقتی با لیبل گزینهٔ انتخاب‌شده متفاوت است (مثلاً نماد کوتاه واحد) */
  triggerLabel?: ReactNode;
}

interface ListPosition {
  left: number;
  width: number;
  maxHeight: number;
  /** برای باز شدن رو به پایین */
  top?: number;
  /** برای باز شدن رو به بالا (لنگر از پایین) */
  bottom?: number;
}

/**
 * لیست بازشوندهٔ سفارشی به‌جای select بومی.
 *
 * چرا: پاپ‌آپ select بومی مرورگر با CSS استایل‌پذیر نیست (کرسر آیتم‌های لیست
 * در کنترل خود مرورگر است، نه صفحه). این کامپوننت همان API سادهٔ value/onChange
 * را دارد و لیست را با role=listbox در پورتال رندر می‌کند تا داخل جدول‌ها و
 * پنل‌های اسکرول‌دار بریده نشود.
 */
export function SelectMenu({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  disabled = false,
  placeholder,
  className = "",
  listClassName = "",
  placement = "auto",
  listMinWidth,
  triggerLabel,
}: SelectMenuProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [position, setPosition] = useState<ListPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const selectedIndex = useMemo(
    () => options.findIndex((option) => option.value === value),
    [options, value]
  );

  const positionList = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const gap = 4;
    const edge = 16;
    const spaceBelow = window.innerHeight - rect.bottom - edge;
    const spaceAbove = rect.top - edge;
    // auto: فقط وقتی پایین جا نیست و بالا بیشتر جا دارد، رو به بالا باز می شود
    const openUp =
      placement === "top"
        ? spaceAbove >= 96 || spaceAbove > spaceBelow
        : placement === "bottom"
          ? false
          : spaceBelow < 240 && spaceAbove > spaceBelow;
    const space = openUp ? spaceAbove : spaceBelow;
    setPosition({
      left: rect.left,
      width: rect.width,
      maxHeight: Math.max(96, Math.min(288, space)),
      ...(openUp
        ? { bottom: window.innerHeight - rect.top + gap }
        : { top: rect.bottom + gap }),
    });
  }, [placement]);

  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, []);

  function openList() {
    if (disabled) return;
    positionList();
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    onChange(option.value);
    close();
    triggerRef.current?.focus();
  }

  function moveActive(step: 1 | -1) {
    if (options.length === 0) return;
    let next = activeIndex;
    for (let i = 0; i < options.length; i += 1) {
      next = (next + step + options.length) % options.length;
      if (!options[next]?.disabled) {
        setActiveIndex(next);
        return;
      }
    }
  }

  // بستن با کلیک بیرون + به‌روز ماندن موقعیت لیست هنگام اسکرول/ریسایز
  useEffect(() => {
    if (!open) return;
    positionList();
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (listRef.current?.contains(target)) return;
      close();
    };
    const onReflow = () => positionList();
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open, close, positionList]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!open) {
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "Enter" ||
        event.key === " "
      ) {
        event.preventDefault();
        openList();
      }
      return;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        close();
        break;
      case "Tab":
        close();
        break;
    }
  }

  // pe-1.5 روی تریگر: فلش انتخابگر همیشه ۶px از لبهٔ فیلد فاصله بگیرد. این کلاس بعد از
  // px-* فراخوان در CSS می‌آید و آن را بازنویسی می‌کند؛ فراخوان نباید pe-* بدهد.
  return (
    <>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : openList())}
        onKeyDown={handleKeyDown}
        className={`flex items-center justify-between gap-1 pe-1.5 text-start ${className}`}
      >
        <span className="min-w-0 truncate">
          {triggerLabel ?? options[selectedIndex]?.label ?? (
            <span className="text-gray-400 dark:text-gray-500">{placeholder}</span>
          )}
        </span>
        <svg
          viewBox="0 0 24 24"
          className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open && position
        ? createPortal(
            <div
              ref={listRef}
              role="listbox"
              aria-label={ariaLabel}
              className={`${DROPDOWN_MENU_BASE_CLASS} fixed z-[200] ${listClassName}`}
              style={{
                top: position.top,
                bottom: position.bottom,
                left: position.left,
                width: Math.max(position.width, listMinWidth ?? 0),
                maxHeight: position.maxHeight,
              }}
            >
              {options.map((option, index) => (
                <div
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  aria-disabled={option.disabled || undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={`flex items-center justify-center text-center ${
                    index === activeIndex
                      ? DROPDOWN_ITEM_ACTIVE_CLASS
                      : option.value === value
                        ? DROPDOWN_ITEM_SELECTED_CLASS
                        : DROPDOWN_ITEM_CLASS
                  } ${option.disabled ? "cursor-not-allowed opacity-40" : ""}`}
                >
                  {option.label}
                </div>
              ))}
            </div>,
            document.body
          )
        : null}
    </>
  );
}
