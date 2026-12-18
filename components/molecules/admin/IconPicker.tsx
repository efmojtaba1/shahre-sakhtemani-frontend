"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/atoms/Icon";
import { svgSpriteHtml } from "@/components/atoms/icons/svg-sprite.content";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useRtlTextField } from "@/hooks/use-rtl-text-field";

/** فهرست آیکون‌های موجود در اسپرایت پروژه (بدون تکرار و مرتب) */
const ICON_NAMES = Array.from(
  new Set([...svgSpriteHtml.matchAll(/<symbol[^>]*\bid="([^"]+)"/g)].map((m) => m[1]))
).sort((a, b) => a.localeCompare(b));

interface IconPickerProps {
  label: string;
  value: string;
  onChange: (name: string) => void;
}

interface MenuRect {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

/** فاصلهٔ لیست از فیلد */
const MENU_GAP = 6;

/**
 * انتخاب‌گر آیکون از اسپرایت پروژه
 * تایپ داخل خود فیلد انجام می‌شود (combobox) و لیست زیر آن فیلتر می‌شود؛
 * نام آیکون فقط به‌صورت tooltip روی هر آیکون دیده می‌شود.
 *
 * لیست در پورتال و با position: fixed رندر می‌شود تا:
 * - باز شدنش چیدمان فرم را جابه‌جا نکند (فیلد توضیحات پایین نرود)؛
 * - انتهای لیست دقیقاً مماس با لبهٔ داخلی پایین پنل فرم بایستد
 *   (مرز با data-icon-picker-boundary مشخص می‌شود) و توسط ناحیهٔ اسکرول بریده نشود.
 *
 * جهت فیلد با locale هم‌گام است (هوک useRtlTextField): در fa/ar راست‌چین
 * می‌ماند و بعد از پاک‌کردن متن، پلیس‌هولدر جابه‌جا و کرسر به چپ نمی‌پرد.
 */
export function IconPicker({ label, value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuRect, setMenuRect] = useState<MenuRect | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const { dir: localeDir } = useLocale();
  const displayValue = open ? query : value;
  const {
    ref: inputRef,
    dir: fieldDir,
    rtlClass,
    rtlListenerProps,
    wrapOnChange,
    wrapOnBlur,
    wrapOnFocus,
  } = useRtlTextField<HTMLInputElement>(localeDir, undefined, displayValue);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ICON_NAMES.filter((n) => n.toLowerCase().includes(q)) : ICON_NAMES;
  }, [query]);

  function close() {
    setOpen(false);
    setQuery("");
  }

  function select(name: string) {
    onChange(name);
    close();
  }

  // موقعیت/ارتفاع لیست: از زیر فیلد تا خط جداکنندهٔ فرم (یا لبهٔ ویوپورت)
  const updateMenuRect = useCallback(() => {
    const field = fieldRef.current;
    if (!field) return;
    const fieldRect = field.getBoundingClientRect();
    const boundary = document.querySelector("[data-icon-picker-boundary]");
    let limit = window.innerHeight - 8;
    if (boundary) {
      const rect = boundary.getBoundingClientRect();
      const borderBottom =
        parseFloat(getComputedStyle(boundary).borderBottomWidth) || 0;
      // لبهٔ داخلی پایین پنل فرم (زیر نوار دکمه‌ها)
      limit = Math.min(rect.bottom - borderBottom, window.innerHeight - 8);
    }
    const top = fieldRect.bottom + MENU_GAP;
    setMenuRect({
      top,
      left: fieldRect.left,
      width: fieldRect.width,
      maxHeight: Math.max(96, Math.floor(limit - top)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuRect();
    window.addEventListener("resize", updateMenuRect);
    window.addEventListener("scroll", updateMenuRect, true);
    return () => {
      window.removeEventListener("resize", updateMenuRect);
      window.removeEventListener("scroll", updateMenuRect, true);
    };
  }, [open, updateMenuRect]);

  // بستن با کلیک بیرون (لیست در پورتال است، پس هر دو ناحیه چک می‌شوند)
  useEffect(() => {
    if (!open) return;
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      close();
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open]);

  return (
    <div ref={rootRef} className="space-y-1.5">
      <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
        {label}
      </label>

      <div
        ref={fieldRef}
        className="flex h-[42px] w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 transition-all focus-within:border-orange-300 focus-within:ring-2 focus-within:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800"
      >
        {value && !query && (
          <Icon name={value} className="h-5 w-5 shrink-0 text-zinc-600 dark:text-gray-300" />
        )}
        <input
          {...rtlListenerProps}
          ref={inputRef}
          value={displayValue}
          onChange={wrapOnChange((e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          })}
          onFocus={wrapOnFocus(() => {
            setOpen(true);
            setQuery("");
          })}
          onBlur={wrapOnBlur()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              close();
              e.currentTarget.blur();
            } else if (e.key === "Enter" && open && filtered[0]) {
              e.preventDefault();
              select(filtered[0]);
            }
          }}
          placeholder="انتخاب آیکون…"
          dir={fieldDir}
          aria-label={label}
          className={`min-w-0 flex-1 bg-transparent text-sm font-dana text-zinc-700 outline-none placeholder:text-gray-400 dark:text-white ${rtlClass}`}
        />
        {value && (
          <button
            type="button"
            aria-label="حذف آیکون"
            title="حذف آیکون"
            onClick={() => {
              onChange("");
              close();
            }}
            className="shrink-0 cursor-pointer text-gray-400 transition-colors hover:text-zinc-600 dark:hover:text-white"
          >
            <Icon name="x-mark" className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          aria-label={open ? "بستن لیست آیکون‌ها" : "باز کردن لیست آیکون‌ها"}
          onClick={() => (open ? close() : setOpen(true))}
          className="shrink-0 cursor-pointer text-gray-400 transition-colors hover:text-zinc-600 dark:hover:text-white"
        >
          <Icon name="chevron-down" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open &&
        menuRect &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              top: menuRect.top,
              left: menuRect.left,
              width: menuRect.width,
              maxHeight: menuRect.maxHeight,
            }}
            className="fixed z-[200] flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg dark:border-white/20 dark:bg-zinc-800"
          >
            <div className="no-scrollbar grid min-h-0 flex-1 grid-cols-5 gap-1 overflow-y-auto sm:grid-cols-6">
              {filtered.map((name) => (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={name}
                  onClick={() => select(name)}
                  className={`flex cursor-pointer items-center justify-center rounded-lg p-1 transition-colors ${
                    value === name
                      ? "bg-orange-300/20 text-orange-300"
                      : "text-zinc-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                  }`}
                >
                  <Icon name={name} className="h-6 w-6 shrink-0" />
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="col-span-full py-3 text-center text-xs text-gray-400">
                  آیکونی پیدا نشد.
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
