"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { enforceRtlOnEmpty, useRtlTextField } from "@/hooks/use-rtl-text-field";
import {
  focusNextFormField,
  handleFormFieldEnterKey,
} from "@/lib/form-field-focus";
import {
  inlineErrorInputClass,
  inlineErrorTextClass,
} from "@/lib/i18n/inline-error-align";
import {
  DROPDOWN_EMPTY_CLASS,
  DROPDOWN_ITEM_ACTIVE_CLASS,
  DROPDOWN_ITEM_CLASS,
  DROPDOWN_MENU_CLASS,
  DROPDOWN_MENU_SHELL_CLASS,
} from "@/lib/dropdown-menu-styles";

/** مقایسهٔ نام گزینه‌ها — فاصلهٔ اضافه/ابتدا-انتها و بزرگی حروف نباید فرق بسازد */
function normalizeOptionName(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

export interface SearchableSelectOption {
  id: number | string;
  name: string;
  /** متن اضافه برای جستجو (مثلاً نام استان) — در فیلتر لحاظ می‌شود، نمایش داده نمی‌شود */
  searchText?: string;
  /** آیکون اختیاری کنار نام گزینه (هم در لیست و هم در فیلد انتخاب‌شده) */
  icon?: React.ReactNode;
  /** گزینه در لیست دیده می‌شود ولی قابل انتخاب نیست (مثلاً انتقال نامجاز وضعیت) */
  disabled?: boolean;
}

interface SearchableSelectProps {
  label: React.ReactNode;
  placeholder?: string;
  searchPlaceholder?: string;
  options: SearchableSelectOption[];
  value: string;
  selectedId?: number | string | null;
  onChange: (name: string, id: number | string | null) => void;
  allowCustom?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  required?: boolean;
  inlineError?: boolean;
  onErrorDismiss?: () => void;
  /** combobox: جستجو در خود فیلد | panel: دکمه + جستجوی جدا داخل منو */
  menuVariant?: "combobox" | "panel";
  /** نمایش باکس جستجو داخل منو — پیش‌فرض true */
  searchable?: boolean;
  /** مخفی کردن لیبل (ارتفاع آن حذف می‌شود) — برای ردیف‌های تکراری در جدول */
  hideLabel?: boolean;
  /** کلاس فیلد — فرم میزبان می‌تواند ارتفاع/رنگ خودش را بدهد (جایگزین کلاس پیش‌فرض) */
  fieldClassName?: string;
  /** پاک‌کردن فیلد و برگشت به مقدار خالی با خالی‌کردن متن */
  clearOnEmpty?: boolean;
  /** کلاس برچسب — فرم میزبان می‌تواند اندازه/رنگ برچسب خودش را بدهد */
  labelClassName?: string;
}

const TRIGGER_CLASS =
  "w-full min-h-[42px] rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 px-4 py-2.5 text-start text-sm font-dana text-zinc-700 dark:text-white cursor-pointer outline-none focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 transition-all";

const FIELD_CLASS =
  "w-full cursor-pointer focus:cursor-text rounded-xl border border-gray-200 dark:border-white/20 bg-white dark:bg-zinc-800 px-4 py-2.5 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 outline-none transition-all";

const PANEL_SEARCH_CLASS =
  "w-full rounded-lg border border-gray-200 dark:border-white/10 bg-transparent px-3 py-2 text-sm font-dana text-zinc-700 dark:text-white placeholder:text-gray-400 outline-none focus:border-orange-300";

const PANEL_MENU_CLASS = `fixed z-[200] flex flex-col overflow-hidden ${DROPDOWN_MENU_SHELL_CLASS}`;

/** فاصله منو تا لبه پایین ظرف فرم (data-field-menu-boundary) */
const MENU_FORM_BOTTOM_GAP = 12;
const MENU_TRIGGER_GAP = 4;
const PANEL_MENU_MAX_HEIGHT = 288;
const COMBOBOX_MENU_MAX_HEIGHT = 224;

/**
 * لیست قابل جستجو — انتخاب از گزینه‌ها یا تایپ مقدار دلخواه (allowCustom)
 */
export function SearchableSelect({
  label,
  placeholder = "انتخاب کنید…",
  searchPlaceholder = "جستجو…",
  options,
  value,
  selectedId = null,
  onChange,
  allowCustom = false,
  disabled = false,
  loading = false,
  error,
  required,
  inlineError = false,
  onErrorDismiss,
  menuVariant = "combobox",
  searchable = true,
  hideLabel = false,
  fieldClassName,
  clearOnEmpty = false,
  labelClassName,
}: SearchableSelectProps) {
  const { dir: localeDir } = useLocale();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasFocusedRef = useRef(false);
  const justClosedRef = useRef(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [searchQuery, setSearchQuery] = useState("");
  const [panelSearch, setPanelSearch] = useState("");
  const [highlight, setHighlight] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const {
    ref: inputRef,
    dir,
    rtlClass,
    wrapOnChange,
  } = useRtlTextField(localeDir, undefined, query);
  const {
    ref: panelSearchInputRef,
    dir: panelSearchDir,
    rtlClass: panelSearchRtlClass,
    wrapOnChange: wrapPanelSearchChange,
  } = useRtlTextField(localeDir, undefined, panelSearch);

  // همگام‌سازی query با value کنترل‌شده — حین رندر (جایگزین useEffect)
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setQuery(value);
  }

  /** گزینه‌ای که نامش دقیقاً برابر متن است (یا undefined) */
  const findExactOption = useCallback(
    (text: string) => {
      const normalized = normalizeOptionName(text);
      if (!normalized) return undefined;
      return options.find((o) => normalizeOptionName(o.name) === normalized);
    },
    [options]
  );

  const activeSearch = searchable
    ? menuVariant === "panel"
      ? panelSearch
      : isEditing
        ? searchQuery
        : ""
    : "";

  const filtered = options.filter((o) => {
    const q = activeSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      o.name.toLowerCase().includes(q) ||
      Boolean(o.searchText?.toLowerCase().includes(q))
    );
  });

  const commitCustom = useCallback(() => {
    const text = query.trim();
    if (!text) {
      // خالی‌کردن فیلد = برگشت به «انتخاب‌نشده» (فقط وقتی فرم میزبان اجازه داده)
      if (clearOnEmpty) onChange("", null);
      return;
    }
    // متنِ بدون تغییر: مقدار انتخاب‌شده دست‌نخورده می‌ماند. پیش‌تر blur (مثلاً
    // کلیک روی دکمه ذخیره) روی فیلد allowCustom دوباره onChange(text, null)
    // صدا می‌زد و شناسه گزینه — مثل cityId — را پاک می‌کرد؛ نتیجه «شهر را
    // انتخاب کنید» با وجود انتخاب‌شدن شهر بود.
    if (normalizeOptionName(text) === normalizeOptionName(value)) return;
    // متنِ دقیقاً برابر یک گزینه = همان گزینه انتخاب می‌شود (شناسه برمی‌گردد)
    // — پیش از این فقط در حالت allowCustom=false بررسی می‌شد.
    const exact = findExactOption(text);
    if (exact) {
      onChange(exact.name, exact.id);
      setOpen(false);
      return;
    }
    if (allowCustom) {
      onChange(text, null);
      setOpen(false);
      return;
    }
    // متن آزادِ بدون گزینهٔ معتبر نباید به‌عنوان مقدار بماند — برگشت به مقدار فعلی
    setQuery(value);
  }, [allowCustom, clearOnEmpty, findExactOption, onChange, query, value]);

  const updateMenuPosition = useCallback(() => {
    const el =
      menuVariant === "panel" ? triggerRef.current : inputRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const boundary = el.closest("[data-field-menu-boundary]");
    const boundaryBottom = boundary
      ? boundary.getBoundingClientRect().bottom
      : window.innerHeight;
    const preferredMax =
      menuVariant === "panel" ? PANEL_MENU_MAX_HEIGHT : COMBOBOX_MENU_MAX_HEIGHT;
    const spaceBelow =
      boundaryBottom - rect.bottom - MENU_TRIGGER_GAP - MENU_FORM_BOTTOM_GAP;
    const maxHeight = Math.max(96, Math.min(preferredMax, spaceBelow));
    setMenuStyle({
      top: rect.bottom + MENU_TRIGGER_GAP,
      left: rect.left,
      width: rect.width,
      maxHeight,
    });
  }, [menuVariant, inputRef]);

  // بستن منو ← پاک‌سازی موقعیت — حین رندر (جایگزین set در useLayoutEffect)
  const [prevMenuOpen, setPrevMenuOpen] = useState(false);
  if (open !== prevMenuOpen) {
    setPrevMenuOpen(open);
    if (!open) {
      setMenuStyle(null);
    }
  }

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
    window.addEventListener("scroll", updateMenuPosition, true);
    window.addEventListener("resize", updateMenuPosition);
    return () => {
      window.removeEventListener("scroll", updateMenuPosition, true);
      window.removeEventListener("resize", updateMenuPosition);
    };
  }, [open, updateMenuPosition, filtered.length]);

  // باز شدن منوی panel ← ریست جستجو — حین رندر (جایگزین useEffect)
  const [prevPanelResetKey, setPrevPanelResetKey] = useState<string | null>(null);
  const panelResetKey = `${open ? "1" : "0"}|${menuVariant}|${searchable ? "1" : "0"}`;
  if (panelResetKey !== prevPanelResetKey) {
    setPrevPanelResetKey(panelResetKey);
    if (open && menuVariant === "panel") {
      setPanelSearch("");
      setHighlight(0);
    }
  }

  useEffect(() => {
    if (!open || menuVariant !== "panel" || !searchable) return;
    window.setTimeout(() => panelSearchInputRef.current?.focus(), 0);
  }, [open, menuVariant, panelSearchInputRef, searchable]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(`[data-searchable-select-list="${listId}"]`)
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [listId]);

  function beginEditing() {
    setIsEditing(true);
    onErrorDismiss?.();
  }

  function selectOption(opt: SearchableSelectOption) {
    if (opt.disabled) return;
    beginEditing();
    onChange(opt.name, opt.id);
    setQuery(opt.name);
    setSearchQuery("");
    setPanelSearch("");
    setOpen(false);
  }

  const selectedOption = options.find(
    (o) => normalizeOptionName(o.name) === normalizeOptionName(value)
  );
  const isEmpty =
    menuVariant === "panel" ? !value.trim() : !query.trim();
  /**
   * متن تایپ‌شده‌ای که هیچ گزینه‌ای با آن جور نیست — در فیلد فقط-انتخاب
   * (allowCustom=false) چنین متنی «مقدار معتبر» نیست و باید خطا بگیرد.
   * پیش‌تر نمایش خطا به `isEmpty` گره خورده بود، پس فیلدی که کاربر در آن نام
   * شهر را تایپ کرده بود هیچ خطایی نشان نمی‌داد و انگار پر بود.
   */
  const hasUnmatchedText =
    menuVariant !== "panel" &&
    !allowCustom &&
    query.trim().length > 0 &&
    !options.some((o) => normalizeOptionName(o.name) === normalizeOptionName(query));
  const showInvalid =
    Boolean(error) && inlineError && !isEditing && (isEmpty || hasUnmatchedText);
  const showInlineError = showInvalid;
  const inlineErrorAlignClass = inlineErrorInputClass(localeDir);
  const inlineErrorTextAlignClass = inlineErrorTextClass(localeDir);
  const effectivePlaceholder = loading
    ? "در حال بارگذاری…"
    : showInlineError
      ? error
      : placeholder;

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open && e.key === "Enter") {
      if (focusNextFormField(e.currentTarget)) {
        e.preventDefault();
        return;
      }
      setOpen(true);
      return;
    }
    if (!open && e.key === "ArrowDown") {
      setOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => nextEnabledIndex(h, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => nextEnabledIndex(h, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[highlight] && !filtered[highlight].disabled) {
        selectOption(filtered[highlight]);
      } else {
        commitCustom();
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function onPanelSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => nextEnabledIndex(h, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => nextEnabledIndex(h, -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[highlight] && !filtered[highlight].disabled)
        selectOption(filtered[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function optionItemClass(idx: number): string {
    return idx === highlight ? DROPDOWN_ITEM_ACTIVE_CLASS : DROPDOWN_ITEM_CLASS;
  }

  /** نزدیک‌ترین گزینهٔ قابل‌انتخاب در جهت جابه‌جایی (گزینه‌های غیرفعال رد می‌شوند) */
  function nextEnabledIndex(from: number, dir: 1 | -1): number {
    for (let i = from + dir; i >= 0 && i < filtered.length; i += dir) {
      if (!filtered[i]?.disabled) return i;
    }
    return from;
  }

  const listContent =
    filtered.length === 0 ? (
      <li className={DROPDOWN_EMPTY_CLASS}>
        {allowCustom
          ? "موردی یافت نشد — همان متن تایپ‌شده استفاده می‌شود."
          : "موردی یافت نشد."}
      </li>
    ) : (
      filtered.map((opt, idx) => (
        <li
          key={opt.id}
          role="option"
          aria-selected={selectedId === opt.id}
          aria-disabled={opt.disabled || undefined}
          className={`${optionItemClass(idx)} ${
            opt.disabled ? "cursor-not-allowed opacity-40" : ""
          }`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => selectOption(opt)}
          onMouseEnter={() => {
            if (!opt.disabled) setHighlight(idx);
          }}
        >
          <span className="flex min-w-0 items-center gap-2">
            {opt.icon && (
              <span aria-hidden className="flex shrink-0 items-center">
                {opt.icon}
              </span>
            )}
            <span className="min-w-0 truncate">{opt.name}</span>
          </span>
        </li>
      ))
    );

  return (
    <div ref={rootRef} className={`relative ${hideLabel ? "" : "space-y-1.5"}`}>
      {!hideLabel && (
        <label
          className={
            labelClassName ??
            "block text-sm font-dana-medium text-zinc-700 dark:text-white"
          }
        >
          {label}
          {required && <span className="text-red-500 mr-1">*</span>}
        </label>
      )}

      {menuVariant === "panel" ? (
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled || loading}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((v) => !v)}
          onKeyDown={(e) => {
            if (!open) {
              handleFormFieldEnterKey(e);
            }
          }}
          className={`${TRIGGER_CLASS} ${
            showInvalid ? "border-red-500 focus:border-red-500 focus:ring-red-500/25" : ""
          }`}
        >
          {value ? (
            <span className="flex items-center gap-2">
              {selectedOption?.icon}
              <span className="line-clamp-2">{value}</span>
            </span>
          ) : (
            <span
              className={
                showInvalid
                  ? `text-red-500 dark:text-red-400 ${inlineErrorTextAlignClass}`
                  : "text-gray-400"
              }
            >
              {effectivePlaceholder}
            </span>
          )}
        </button>
      ) : (
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            dir={dir}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            disabled={disabled || loading}
            readOnly={!searchable}
            placeholder={effectivePlaceholder}
            value={query}
            aria-invalid={showInvalid || undefined}
            onChange={wrapOnChange((e) => {
              if (!searchable) return;
              beginEditing();
              const nextText = e.target.value;
              setQuery(nextText);
              setSearchQuery(nextText);
              setOpen(true);
              setHighlight(0);
              if (allowCustom) {
                onChange(nextText, null);
                return;
              }
              // فیلد فقط-انتخاب (مثل شهر در فرم ویرایش کاربر): به‌محض کامل شدن
              // نام یک گزینه، شناسه همان لحظه ثبت می‌شود. پیش‌تر فقط blur این
              // کار را با ۱۵۰ms تأخیر انجام می‌داد، پس کلیک مستقیم روی «ذخیره»
              // پیش از آن اعتبارسنجی می‌شد و با وجود نام درست در فیلد، خطای
              // «شهر را انتخاب کنید» می‌گرفت و کاربر مجبور می‌شد دوباره انتخاب کند.
              const exactWhileTyping = findExactOption(nextText);
              if (exactWhileTyping) onChange(exactWhileTyping.name, exactWhileTyping.id);
            })}
            onFocus={() => {
              wasFocusedRef.current = true;
              beginEditing();
              setSearchQuery("");
              setOpen(true);
            }}
            onMouseDown={(e) => {
              if (open) {
                e.preventDefault();
                setOpen(false);
                justClosedRef.current = true;
              }
            }}
            onClick={() => {
              if (justClosedRef.current) {
                justClosedRef.current = false;
                return;
              }
              if (!searchable) {
                setOpen(true);
              } else if (!open) {
                setOpen(true);
              }
            }}
            onBlur={(e) => {
              setIsEditing(false);
              window.setTimeout(() => {
                if (!rootRef.current?.contains(document.activeElement)) {
                  commitCustom();
                }
              }, 150);
              enforceRtlOnEmpty(e.currentTarget, localeDir, undefined);
            }}
            onKeyDown={onKeyDown}
            className={`${fieldClassName ?? FIELD_CLASS} ${rtlClass} ${
              selectedOption?.icon ? "ps-10" : ""
            } ${
              !searchable ? "cursor-pointer caret-transparent pe-10" : ""
            } ${
              showInvalid
                ? "border-red-500 focus:border-red-500 focus:ring-red-500/25"
                : ""
            } ${
              showInlineError
                ? `placeholder:text-red-500 dark:placeholder:text-red-400 ${inlineErrorAlignClass}`
                : ""
            }`}
          />
          {selectedOption?.icon && (
            <span
              className="pointer-events-none absolute inset-y-0 start-3 flex items-center"
              aria-hidden
            >
              {selectedOption.icon}
            </span>
          )}
          {!disabled && (
            <span
              className="absolute inset-y-0 end-1.5 flex items-center cursor-pointer text-gray-400 dark:text-gray-500"
              aria-hidden
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOpen((v) => !v)}
            >
              <Icon name="chevron-down-mini" className="h-4 w-4 shrink-0" />
            </span>
          )}
        </div>
      )}

      {error && !inlineError && (
        <p className="text-xs text-red-600 font-dana" role="alert">
          {error}
        </p>
      )}

      {/* فیلد متن دارد، پس خطا در placeholder جا نمی‌شود و زیر فیلد می‌آید */}
      {showInvalid && !isEmpty && menuVariant !== "panel" && (
        <p className={`text-xs text-red-600 font-dana ${inlineErrorTextAlignClass}`} role="alert">
          {error}
        </p>
      )}

      {typeof document !== "undefined" &&
        open &&
        !disabled &&
        !loading &&
        menuStyle &&
        createPortal(
          menuVariant === "panel" ? (
            <div
              data-searchable-select-list={listId}
              style={{
                top: menuStyle.top,
                left: menuStyle.left,
                width: menuStyle.width,
                maxHeight: menuStyle.maxHeight,
              }}
              className={PANEL_MENU_CLASS}
            >
              {searchable && (
                <div className="shrink-0 p-2 border-b border-gray-100 dark:border-white/10">
                  <input
                    ref={panelSearchInputRef}
                    type="search"
                    dir={panelSearchDir}
                    value={panelSearch}
                    onChange={wrapPanelSearchChange((e) => {
                      setPanelSearch(e.target.value);
                      setHighlight(0);
                    })}
                    onKeyDown={onPanelSearchKeyDown}
                    placeholder={searchPlaceholder}
                    className={`${PANEL_SEARCH_CLASS} ${panelSearchRtlClass}`}
                  />
                </div>
              )}
              <ul
                id={listId}
                role="listbox"
                className="dropdown-scroll min-h-0 flex-1 overflow-y-auto py-1"
              >
                {listContent}
              </ul>
            </div>
          ) : (
            <ul
              id={listId}
              data-searchable-select-list={listId}
              role="listbox"
              style={{
                top: menuStyle.top,
                left: menuStyle.left,
                width: menuStyle.width,
                maxHeight: menuStyle.maxHeight,
              }}
              className={DROPDOWN_MENU_CLASS}
            >
              {listContent}
            </ul>
          ),
          document.body
        )}
    </div>
  );
}
