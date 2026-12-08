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
 * انتخاب‌گر آیکون از اسپرایت پروژه — جستجو + پیش‌نمایش، بدون نیاز به حفظ نام‌ها
 */
export function IconPicker({ label, value, onChange }: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ICON_NAMES.filter((n) => n.toLowerCase().includes(q)) : ICON_NAMES;
  }, [query]);

  return (
    <div className="space-y-1.5">
      <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-[42px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white"
      >
        <span className="flex min-w-0 items-center gap-2">
          {value ? (
            <>
              <Icon name={value} className="h-5 w-5 shrink-0" />
              <span className="truncate" dir="ltr">
                {value}
              </span>
            </>
          ) : (
            <span className="text-gray-400">انتخاب آیکون</span>
          )}
        </span>
        <Icon name="chevron-down" className="h-4 w-4 shrink-0" />
      </button>

      {open && (
        <div className="rounded-xl border border-gray-200 bg-white p-2 dark:border-white/20 dark:bg-zinc-800">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجوی آیکون…"
            className="mb-2 h-9 w-full rounded-lg border border-gray-200 bg-transparent px-3 text-xs font-dana text-zinc-700 outline-none focus:border-orange-300 dark:border-white/15 dark:text-white"
          />
          <div className="grid max-h-48 grid-cols-4 gap-1 overflow-y-auto sm:grid-cols-6">
            {filtered.map((name) => (
              <button
                key={name}
                type="button"
                title={name}
                onClick={() => {
                  onChange(name);
                  setOpen(false);
                }}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-lg p-2 text-[10px] transition-colors ${
                  value === name
                    ? "bg-orange-300/20 text-orange-300"
                    : "text-zinc-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-white/5"
                }`}
              >
                <Icon name={name} className="h-5 w-5" />
                <span className="w-full truncate text-center" dir="ltr">
                  {name}
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <p className="col-span-full py-4 text-center text-xs text-gray-400">
                آیکونی پیدا نشد.
              </p>
            )}
          </div>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="mt-2 w-full cursor-pointer rounded-lg py-1 text-center text-xs text-zinc-500 hover:text-zinc-700 dark:text-gray-400 dark:hover:text-white"
            >
              حذف آیکون
            </button>
          )}
        </div>
      )}
    </div>
  );
}
