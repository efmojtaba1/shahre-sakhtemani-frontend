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

export interface SelectMenuOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

interface SelectMenuProps {
  value: string;
  options: SelectMenuOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  disabled?: boolean;
  /** کلاس تریگر — همان کلاس select بومی قبلی */
  className?: string;
  /** کلاس اضافهٔ لیست بازشونده */
  listClassName?: string;
}

interface ListPosition {
  top: number;
  left: number;
  width: number;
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
  value,
  options,
  onChange,
  ariaLabel,
  disabled = false,
  className = "",
  listClassName = "",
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
    setPosition({ top: rect.bottom + 4, left: rect.left, width: rect.width });
  }, []);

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

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => (open ? close() : openList())}
        onKeyDown={handleKeyDown}
        className={`flex items-center justify-center gap-1 ${className}`}
      >
        <span className="min-w-0 truncate">{options[selectedIndex]?.label ?? null}</span>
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
              className={`fixed z-[120] overflow-hidden rounded-xl border border-gray-100 bg-white py-1 shadow-xl dark:border-white/10 dark:bg-zinc-800 ${listClassName}`}
              style={{ top: position.top, left: position.left, width: position.width }}
            >
              {options.map((option, index) => (
                <div
                  key={option.value}
                  role="option"
                  aria-selected={option.value === value}
                  aria-disabled={option.disabled || undefined}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={`cursor-pointer px-2.5 py-2 text-center text-sm transition-colors ${
                    option.value === value
                      ? "bg-orange-100 font-dana-medium text-orange-600 dark:bg-orange-500/15 dark:text-orange-300"
                      : "text-zinc-700 dark:text-gray-200"
                  } ${index === activeIndex ? "bg-gray-100 dark:bg-white/10" : ""} ${
                    option.disabled ? "cursor-not-allowed opacity-40" : ""
                  }`}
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
