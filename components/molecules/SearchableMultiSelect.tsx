"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/atoms/Icon";
import type { SearchableSelectOption } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import { enforceRtlOnEmpty, useRtlTextField } from "@/hooks/use-rtl-text-field";

interface SearchableMultiSelectProps {
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  options: SearchableSelectOption[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  disabled?: boolean;
  disabledClickMessage?: string;
  hint?: ReactNode;
  selectedBelowHint?: boolean;
  /**
   * کلاس ناحیهٔ رزروشده برای چیپ‌های انتخاب‌شده (زیر فیلد). وقتی داده شود
   * این ناحیه حتی بدون چیپ هم رندر می‌شود تا انتخاب مقادیر، ارتفاع صفحه
   * را تغییر ندهد (مثلاً min-h ثابت در ویو موبایل).
   */
  chipsReservedClassName?: string;
  /** combobox: جستجو در خود فیلد | panel: دکمه + جستجوی جدا داخل منو */
  menuVariant?: "combobox" | "panel";
  /**
   * عنصری (مثلاً دکمهٔ افزودن) که در کنار خود فیلد، در یک ردیف افقی
   * قرار می‌گیرد. برخلاف قرار دادن دکمه بیرون کامپوننت، این عنصر همیشه
   * با خود فیلد هم‌تراز می‌ماند و به پایین hint/chips کشیده نمی‌شود.
   */
  trailingAccessory?: ReactNode;
  onQueryChange?: (query: string) => void;
  keyboardNav?: boolean;
  showChips?: boolean;
  searchIcon?: boolean;
  /**
   * سقف ارتفاع منوی combobox بر حسب پیکسل (پیش‌فرض COMBOBOX_MENU_MAX_HEIGHT).
   * مقدار Number.POSITIVE_INFINITY یعنی تا لبهٔ پایینی ظرف
   * `data-field-menu-boundary` باز شود.
   */
  menuMaxHeight?: number;
  /**
   * ریل اسکرول بیرونی کنار منو (پیش‌فرض روشن). با false اسکرول‌بار نازک
   * داخل خودِ کادر نتایج می‌نشیند.
   */
  menuRail?: boolean;
  /** فاصلهٔ منو از لبهٔ پایینی ظرف مرز (پیش‌فرض ۱۲px) */
  menuBottomGap?: number;
}

const TRIGGER_CLASS =
  "w-full min-h-[42px] rounded-xl border bg-white dark:bg-zinc-800 px-3 py-2 text-start text-sm font-dana text-zinc-700 dark:text-white cursor-pointer outline-none";

const FIELD_CLASS =
  "w-full cursor-pointer focus:cursor-text rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 outline-none transition-all";

const PANEL_SEARCH_CLASS =
  "w-full rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 py-2 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 outline-none focus:border-orange-300";

const MENU_FORM_BOTTOM_GAP = 12;
const MENU_TRIGGER_GAP = 4;
const COMBOBOX_MENU_MAX_HEIGHT = 224;

const CHEVRON_BTN_CLASS =
  "absolute left-3 top-1/2 z-10 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-gray-500 transition-colors hover:text-orange-300 dark:text-gray-400 dark:hover:text-orange-200";

/**
 * انتخاب چندگانه با جستجو
 */
export function SearchableMultiSelect({
  label,
  placeholder = "انتخاب کنید…",
  searchPlaceholder = "جستجو…",
  options,
  selectedIds,
  onChange,
  disabled,
  disabledClickMessage,
  hint,
  selectedBelowHint = false,
  chipsReservedClassName,
  menuVariant = "panel",
  trailingAccessory,
  onQueryChange,
  keyboardNav = false,
  showChips = true,
  searchIcon = false,
  menuMaxHeight,
  menuRail = true,
  menuBottomGap,
}: SearchableMultiSelectProps) {
  const { dir: localeDir } = useLocale();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ignoreBlurRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [showDisabledError, setShowDisabledError] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const { ref: searchRef, dir: fieldDir, rtlClass, wrapOnChange } =
    useRtlTextField<HTMLInputElement>(localeDir, undefined, query);

  const isCombobox = menuVariant === "combobox";
  const comboboxInputRef = isCombobox ? inputRef : searchRef;

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(`[data-searchable-multi-list="${listId}"]`)
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [listId]);

  // خاموش شدن دکمه ← پاک‌سازی خطا — حین رندر (جایگزین useEffect)
  const [prevDisabled, setPrevDisabled] = useState(disabled);
  if (disabled !== prevDisabled) {
    setPrevDisabled(disabled);
    if (!disabled) setShowDisabledError(false);
  }

  const filtered = options.filter((o) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return o.name.toLowerCase().includes(q);
  });

  function toggle(id: number) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  const selectedLabels = options
    .filter((o) => selectedIds.includes(Number(o.id)))
    .map((o) => o.name);

  const showSelectionInTrigger =
    !isCombobox && !selectedBelowHint && selectedLabels.length > 0;

  const showChipsBelow =
    showChips && (isCombobox || selectedBelowHint) && selectedLabels.length > 0;

  const selectedChips =
    showChips && selectedLabels.length > 0 ? (
      <div className="flex flex-wrap gap-1.5">
        {selectedLabels.map((name, i) => (
          <span
            key={`${name}-${i}`}
            className="badge-center rounded-lg bg-orange-100 dark:bg-orange-900/30 px-2 py-0.5 text-xs font-dana text-orange-800 dark:text-orange-200"
          >
            {name}
          </span>
        ))}
      </div>
    ) : null;

  const updateMenuPosition = useCallback((el: HTMLInputElement | null) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const boundary = el.closest("[data-field-menu-boundary]");
    const boundaryBottom = boundary
      ? boundary.getBoundingClientRect().bottom
      : window.innerHeight;
    const spaceBelow =
      boundaryBottom - rect.bottom - MENU_TRIGGER_GAP - (menuBottomGap ?? MENU_FORM_BOTTOM_GAP);
    const cap = menuMaxHeight ?? COMBOBOX_MENU_MAX_HEIGHT;
    const maxHeight = Math.max(96, Math.min(cap, spaceBelow));
    setMenuStyle({
      top: rect.bottom + MENU_TRIGGER_GAP,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  }, [menuMaxHeight, menuBottomGap]);

  // بستن منو ← پاک‌سازی موقعیت — حین رندر (جایگزین set در useLayoutEffect)
  const [prevMenuOpen, setPrevMenuOpen] = useState(false);
  const menuOpenNow = open && isCombobox;
  if (menuOpenNow !== prevMenuOpen) {
    setPrevMenuOpen(menuOpenNow);
    if (!menuOpenNow) {
      setMenuStyle(null);
    }
  }

  useLayoutEffect(() => {
    if (!open || !isCombobox) return;
    updateMenuPosition(comboboxInputRef.current);
    const reposition = () => updateMenuPosition(comboboxInputRef.current);
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, isCombobox, updateMenuPosition, filtered.length, comboboxInputRef]);

  function handleTriggerClick() {
    if (disabled) {
      if (disabledClickMessage) setShowDisabledError(true);
      return;
    }
    setOpen((v) => !v);
  }

  function toggleMenu() {
    if (disabled) {
      if (disabledClickMessage) setShowDisabledError(true);
      return;
    }
    setOpen((prev) => {
      const next = !prev;
      if (next && isCombobox) {
        window.setTimeout(() => inputRef.current?.focus(), 0);
      }
      return next;
    });
  }

  function closeMenu() {
    setOpen(false);
    if (isCombobox) {
      setQuery("");
      onQueryChange?.("");
    }
  }

  const highlightIndex = filtered.length ? Math.min(activeIndex, filtered.length - 1) : -1;

  useEffect(() => {
    if (!open || !keyboardNav) return;
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [highlightIndex, open, keyboardNav]);

  useLayoutEffect(() => {
    if (!keyboardNav || !menuStyle) return;
    const list = listRef.current;
    const spacer = spacerRef.current;
    if (list && spacer) spacer.style.height = `${list.scrollHeight}px`;
  }, [keyboardNav, menuStyle, filtered.length]);

  function syncRailFromList() {
    const list = listRef.current;
    const rail = railRef.current;
    if (list && rail && rail.scrollTop !== list.scrollTop) rail.scrollTop = list.scrollTop;
  }

  function syncListFromRail() {
    const list = listRef.current;
    const rail = railRef.current;
    if (list && rail && list.scrollTop !== rail.scrollTop) list.scrollTop = rail.scrollTop;
  }

  function handleComboKeyDown(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        closeMenu();
      }
      return;
    }
    if (!open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(Math.min(highlightIndex + 1, Math.max(filtered.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(Math.max(highlightIndex - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const option = filtered[highlightIndex];
      if (option) toggle(Number(option.id));
    }
  }

  function handleChevronMouseDown(e: { preventDefault(): void }) {
    e.preventDefault();
    ignoreBlurRef.current = true;
  }

  const chevronButton = (
    <button
      type="button"
      tabIndex={-1}
      aria-expanded={open}
      aria-controls={listId}
      disabled={disabled}
      onMouseDown={handleChevronMouseDown}
      onClick={toggleMenu}
      className={`${CHEVRON_BTN_CLASS} ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
    >
      <Icon
        name="chevron-down-mini"
        className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
      />
    </button>
  );

  const showDisabledClickError =
    disabled && showDisabledError && Boolean(disabledClickMessage);

  const optionsList = (
    <ul
      ref={listRef}
      id={listId}
      onScroll={keyboardNav && menuRail ? syncRailFromList : undefined}
      style={keyboardNav && menuStyle ? { maxHeight: menuStyle.maxHeight } : undefined}
      className={
        keyboardNav
          ? menuRail
            ? "no-scrollbar overflow-y-auto py-1"
            : "scrollbar-ghost overflow-y-auto py-1 pe-1"
          : "dropdown-scroll max-h-48 overflow-y-auto py-1"
      }
    >
      {filtered.length === 0 ? (
        <li className="px-3 py-2 text-sm font-dana text-gray-500">
          موردی یافت نشد.
        </li>
      ) : (
        filtered.map((opt, index) => {
          const id = Number(opt.id);
          const checked = selectedIds.includes(id);
          const highlighted = index === highlightIndex;
          return (
            <li key={opt.id}>
              <label
                data-active={highlighted ? "true" : undefined}
                className={`flex items-center gap-2 px-3 py-2 text-sm font-dana text-zinc-700 dark:text-white cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-700 ${
                  highlighted ? "bg-orange-50 dark:bg-zinc-700" : ""
                }`}
                onMouseDown={(e) => e.preventDefault()}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => {
                    setActiveIndex(index);
                    toggle(id);
                  }}
                  className="rounded border-gray-300 text-orange-400 cursor-pointer"
                />
                {opt.name}
              </label>
            </li>
          );
        })
      )}
    </ul>
  );

  const comboboxMenu =
    typeof document !== "undefined" &&
    open &&
    !disabled &&
    isCombobox &&
    menuStyle
      ? createPortal(
          keyboardNav ? (
            <div
              data-searchable-multi-list={listId}
              onMouseDown={() => {
                ignoreBlurRef.current = true;
              }}
              style={{
                top: menuStyle.top,
                left: menuStyle.left,
                width: menuStyle.width,
              }}
              className="fixed z-[200] flex items-stretch gap-1.5"
            >
              <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 shadow-lg">
                {optionsList}
              </div>
              {menuRail ? (
                <div
                  className="admin-list-scrollbar-rail-outer group hidden w-[15px] shrink-0 flex-col items-center self-stretch overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10 lg:flex"
                  aria-hidden
                >
                  <div
                    ref={railRef}
                    onScroll={syncListFromRail}
                    className="admin-list-scrollbar-rail min-h-0 w-[9px] flex-1 overflow-y-auto overflow-x-hidden lg:overscroll-contain"
                  >
                    <div ref={spacerRef} className="w-px shrink-0" aria-hidden />
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div
              data-searchable-multi-list={listId}
              onMouseDown={() => {
                ignoreBlurRef.current = true;
              }}
              style={{
                top: menuStyle.top,
                left: menuStyle.left,
                width: menuStyle.width,
                maxHeight: menuStyle.maxHeight,
              }}
              className="dropdown-scroll fixed z-[200] overflow-y-auto rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 shadow-lg"
            >
              {optionsList}
            </div>
          ),
          document.body
        )
      : null;

  return (
    <div ref={rootRef} className="relative space-y-2">
      {label ? (
        <label className="block text-sm font-dana-medium text-zinc-700 dark:text-white">
          {label}
        </label>
      ) : null}
      <div className={trailingAccessory ? "flex items-start gap-2" : undefined}>
        <div className="relative flex-1">
          {chevronButton}
          {isCombobox && searchIcon ? (
            <span className="pointer-events-none absolute inset-y-0 start-3 z-10 flex items-center text-gray-400 dark:text-gray-300">
              <svg className="h-4 w-4" aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
                />
              </svg>
            </span>
          ) : null}
          {isCombobox ? (
          <input
            ref={inputRef}
            type="text"
            dir={fieldDir}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            disabled={disabled}
            placeholder={showDisabledClickError ? disabledClickMessage : searchPlaceholder}
            value={query}
            onChange={wrapOnChange((e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              onQueryChange?.(e.target.value);
              setOpen(true);
            })}
            onKeyDown={keyboardNav ? handleComboKeyDown : undefined}
            onFocus={() => {
              if (disabled) {
                if (disabledClickMessage) setShowDisabledError(true);
                return;
              }
              setOpen(true);
            }}
            onBlur={(e) => {
              window.setTimeout(() => {
                if (ignoreBlurRef.current) {
                  ignoreBlurRef.current = false;
                  return;
                }
                const active = document.activeElement;
                if (
                  rootRef.current?.contains(active) ||
                  (active instanceof Element &&
                    active.closest(`[data-searchable-multi-list="${listId}"]`))
                ) {
                  return;
                }
                closeMenu();
              }, 0);
              enforceRtlOnEmpty(e.currentTarget, localeDir, undefined);
            }}
            onClick={() => {
              if (disabled && disabledClickMessage) setShowDisabledError(true);
            }}
            className={`${FIELD_CLASS} pl-10 ${searchIcon ? "ps-10" : ""} ${rtlClass} ${
              showDisabledClickError
                ? "border-red-400 dark:border-red-500/70 placeholder:text-red-500 dark:placeholder:text-red-400"
                : ""
            } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
          />
        ) : (
          <>
            <button
              type="button"
              aria-disabled={disabled}
              onClick={handleTriggerClick}
              className={`${TRIGGER_CLASS} pl-10 ${
                showDisabledClickError
                  ? "border-red-400 dark:border-red-500/70"
                  : "border-gray-200 dark:border-white/20"
              } ${disabled && !disabledClickMessage ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              {showSelectionInTrigger ? (
                <span className="line-clamp-2">{selectedLabels.join("، ")}</span>
              ) : showDisabledClickError ? (
                <span className="text-red-500 dark:text-red-400">
                  {disabledClickMessage}
                </span>
              ) : (
                <span className="text-gray-400">{placeholder}</span>
              )}
            </button>
            {open && !disabled && (
              <div
                className="absolute start-0 end-0 top-full z-50 mt-1 rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 shadow-lg overflow-hidden"
                onMouseDown={(e) => e.preventDefault()}
              >
                <div className="p-2 border-b border-gray-100 dark:border-white/10">
                  <input
                    ref={searchRef}
                    type="search"
                    dir={fieldDir}
                    value={query}
                    onChange={wrapOnChange((e) => setQuery(e.target.value))}
                    placeholder={searchPlaceholder}
                    className={`${PANEL_SEARCH_CLASS} ${rtlClass}`}
                  />
                </div>
                {optionsList}
              </div>
            )}
          </>
        )}
        </div>
        {trailingAccessory ?? null}
      </div>
      {comboboxMenu}
      {!showChipsBelow && selectedChips}
      {hint && <p className="text-xs font-dana text-gray-500">{hint}</p>}
      {showChipsBelow &&
        (chipsReservedClassName ? (
          <div className={chipsReservedClassName}>{selectedChips}</div>
        ) : (
          selectedChips
        ))}
    </div>
  );
}
