"use client";

import type { ReactNode } from "react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
const FILTER_CHIP_BASE =
  "inline-flex h-8 cursor-pointer shrink-0 items-center rounded-lg border px-2.5 text-xs font-dana transition-all";
const FILTER_CHIP_ACTIVE =
  "border-orange-300/50 bg-orange-300/20 text-orange-300 dark:text-orange-200";
const FILTER_CHIP_IDLE =
  "border-gray-200 text-zinc-600 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-300 dark:hover:text-orange-200";

/** هم‌تراز با SearchableSelect (menuVariant=panel) */
const PANEL_TRIGGER_CLASS =
  "inline-flex h-8 min-w-[5.5rem] max-w-[9rem] cursor-pointer items-center justify-between gap-1 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white dark:focus:border-orange-300 dark:focus:ring-orange-300/20";

const PANEL_MENU_CLASS =
  "dropdown-scroll fixed z-[200] flex flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg dark:border-white/10 dark:bg-zinc-800";

const PANEL_ITEM_CLASS =
  "text-zinc-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-zinc-700";

const PANEL_ITEM_SELECTED_CLASS =
  "bg-gray-50 text-zinc-700 dark:bg-zinc-700 dark:text-white";

const MENU_TRIGGER_GAP = 4;
const MENU_FORM_BOTTOM_GAP = 12;
const PANEL_MENU_MAX_HEIGHT = 288;

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m19.5 8.25-7.5 7.5-7.5-7.5"
      />
    </svg>
  );
}

interface AdminPanelSearchStatusFiltersProps<T extends string> {
  filters: readonly T[];
  value: T;
  onChange: (value: T) => void;
  getLabel: (filter: T) => ReactNode;
  ariaLabel: string;
  /**
   * آیتم‌های منوی موبایل وقتی با filters یکی نیستند — مثلاً چیپ‌های وضعیت که
   * «همه» را در دسکتاپ ندارند ولی منوی موبایل برای ریست کردن به آن نیاز دارد.
   */
  mobileFilters?: readonly T[];
  /**
   * دسکتاپ: chips (پیش‌فرض) یا dropdown.
   * dropdown — همان منوی موبایل، در همهٔ ویوها؛ برای فیلترهای چندوضعیتی
   * مثل سفارشات و مرسولات که چیپ‌ها جا نمی‌شوند.
   */
  variant?: "chips" | "dropdown";
}

interface MobileFilterPanelDropdownProps<T extends string> {
  filters: readonly T[];
  value: T;
  onChange: (value: T) => void;
  getLabel: (filter: T) => ReactNode;
  ariaLabel: string;
}

function MobileFilterPanelDropdown<T extends string>({
  filters,
  value,
  onChange,
  getLabel,
  ariaLabel,
  alwaysVisible = false,
}: MobileFilterPanelDropdownProps<T> & { alwaysVisible?: boolean }) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    minWidth: number;
    maxWidth: number;
    maxHeight: number;
  } | null>(null);

  // بستن منو → پاک‌سازی موقعیت — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) setMenuStyle(null);
  }

  const updateMenuPosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const boundary = el.closest("[data-field-menu-boundary]");
    const boundaryBottom = boundary
      ? boundary.getBoundingClientRect().bottom
      : window.innerHeight;
    const spaceBelow =
      boundaryBottom - rect.bottom - MENU_TRIGGER_GAP - MENU_FORM_BOTTOM_GAP;
    const maxHeight = Math.max(96, Math.min(PANEL_MENU_MAX_HEIGHT, spaceBelow));
    const boundaryRect = boundary?.getBoundingClientRect();
    const viewportMaxWidth = boundaryRect
      ? boundaryRect.right - rect.left - 8
      : window.innerWidth - rect.left - 8;
    setMenuStyle({
      top: rect.bottom + MENU_TRIGGER_GAP,
      left: rect.left,
      minWidth: rect.width,
      maxWidth: Math.max(rect.width, viewportMaxWidth),
      maxHeight,
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
    window.addEventListener("scroll", updateMenuPosition, true);
    window.addEventListener("resize", updateMenuPosition);
    return () => {
      window.removeEventListener("scroll", updateMenuPosition, true);
      window.removeEventListener("resize", updateMenuPosition);
    };
  }, [open, updateMenuPosition, filters.length]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(`[data-admin-filter-menu="${listId}"]`)
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [listId]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function selectFilter(filter: T) {
    onChange(filter);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className={alwaysVisible ? undefined : "lg:hidden"}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className={PANEL_TRIGGER_CLASS}
      >
        <span className="min-w-0 truncate">{getLabel(value)}</span>
        <ChevronDownIcon className="h-3.5 w-3.5 shrink-0 text-gray-400" />
      </button>

      {typeof document !== "undefined" &&
        open &&
        menuStyle &&
        createPortal(
          <div
            data-admin-filter-menu={listId}
            style={{
              top: menuStyle.top,
              left: menuStyle.left,
              minWidth: menuStyle.minWidth,
              maxWidth: menuStyle.maxWidth,
              maxHeight: menuStyle.maxHeight,
            }}
            className={`${PANEL_MENU_CLASS} w-max`}
          >
            <ul
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className="dropdown-scroll min-h-0 flex-1 overflow-y-auto py-1"
            >
              {filters.map((filter) => {
                const isSelected = value === filter;
                return (
                  <li
                    key={filter}
                    role="option"
                    aria-selected={isSelected}
                    className={`cursor-pointer whitespace-nowrap px-4 py-2 text-sm font-dana ${
                      isSelected ? PANEL_ITEM_SELECTED_CLASS : PANEL_ITEM_CLASS
                    }`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectFilter(filter)}
                  >
                    {getLabel(filter)}
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
}

/**
 * فیلتر وضعیت در نوار جستجوی پنل ادمین — موبایل: منوی پنلی؛ دسکتاپ: چیپ
 */
export function AdminPanelSearchStatusFilters<T extends string>({
  filters,
  value,
  onChange,
  getLabel,
  ariaLabel,
  mobileFilters,
  variant = "chips",
}: AdminPanelSearchStatusFiltersProps<T>) {
  const dropdownFilters = mobileFilters ?? filters;
  if (variant === "dropdown") {
    return (
      <MobileFilterPanelDropdown
        filters={dropdownFilters}
        value={value}
        onChange={onChange}
        getLabel={getLabel}
        ariaLabel={ariaLabel}
        alwaysVisible
      />
    );
  }

  return (
    <>
      <MobileFilterPanelDropdown
        filters={dropdownFilters}
        value={value}
        onChange={onChange}
        getLabel={getLabel}
        ariaLabel={ariaLabel}
      />
      <div
        className="hidden items-center gap-1.5 lg:flex"
        role="group"
        aria-label={ariaLabel}
      >
        {filters.map((filter) => {
          const isActive = value === filter;
          return (
            <button
              key={filter}
              type="button"
              aria-pressed={isActive}
              onClick={() => onChange(filter)}
              className={`${FILTER_CHIP_BASE} ${
                isActive ? FILTER_CHIP_ACTIVE : FILTER_CHIP_IDLE
              }`}
            >
              {getLabel(filter)}
            </button>
          );
        })}
      </div>
    </>
  );
}
