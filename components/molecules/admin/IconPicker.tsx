"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { svgSpriteHtml } from "@/components/atoms/icons/svg-sprite.content";

/** فهرست آیکون‌های موجود در اسپرایت پروژه (بدون تکرار و مرتب) */
const ICON_NAMES = Array.from(
  new Set([...svgSpriteHtml.matchAll(/<symbol[^>]*\bid="([^"]+)"/g)].map((m) => m[1]))
).sort((a, b) => a.localeCompare(b));

interface IconPickerProps {
  label: string;
  value: string;
  onChange: (name: string) => void;
}

/**
 * انتخاب‌گر آیکون از اسپرایت پروژه
 * تایپ داخل خود فیلد انجام می‌شود (combobox) و لیست زیر آن فیلتر می‌شود؛
 * نام آیکون فقط به‌صورت tooltip روی هر آیکون دیده می‌شود.
 */
export function IconPicker({ label, value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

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

  return (
    <div className="space-y-1.5">
      <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
        {label}
      </label>

      <div className="flex h-[42px] w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 transition-all focus-within:border-orange-300 focus-within:ring-2 focus-within:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800">
        {value && !query && (
          <Icon name={value} className="h-5 w-5 shrink-0 text-zinc-600 dark:text-gray-300" />
        )}
        <input
          value={open ? query : value}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setQuery("");
          }}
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
          dir="ltr"
          aria-label={label}
          className="min-w-0 flex-1 bg-transparent text-sm font-dana text-zinc-700 outline-none placeholder:text-gray-400 dark:text-white"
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

      {open && (
        <div className="rounded-xl border border-gray-200 bg-white p-1.5 dark:border-white/20 dark:bg-zinc-800">
          <div className="grid max-h-44 grid-cols-5 gap-1 overflow-y-auto sm:grid-cols-6">
            {filtered.map((name) => (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={name}
                onClick={() => select(name)}
                className={`flex cursor-pointer items-center justify-center rounded-lg p-2 transition-colors ${
                  value === name
                    ? "bg-orange-300/20 text-orange-300"
                    : "text-zinc-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                }`}
              >
                <Icon name={name} className="h-5 w-5" />
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="col-span-full py-3 text-center text-xs text-gray-400">
                آیکونی پیدا نشد.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
