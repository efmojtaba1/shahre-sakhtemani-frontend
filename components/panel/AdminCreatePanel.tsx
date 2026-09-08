"use client";

import { useState } from "react";

/** فرم ایجاد/ویرایش پنل ادمین — الگوی Coffeshop AdminCatalogNameCreatePanel (سکین CITY) */
const PANEL =
  "rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-800";
const INPUT =
  "h-12 w-full rounded-2xl border border-gray-200/80 bg-white/95 px-4 text-sm text-ink outline-none transition focus:border-brand/60 focus:shadow-[inset_0_0_0_2px_rgba(90,87,214,0.3)] dark:border-white/10 dark:bg-zinc-800/95 dark:text-gray-200";
const SECONDARY =
  "flex h-10 items-center gap-2 rounded-xl border border-gray-200/80 px-4 text-xs font-bold text-ink-secondary transition hover:border-brand/40 hover:text-brand dark:border-white/10 dark:text-gray-300";

export function AdminCreatePanel({
  title,
  fields,
  submitLabel = "ذخیره",
  onBack,
  onSubmit,
  isPending = false,
  fieldError,
  submitError,
}: {
  title: string;
  /** [key, label, type?] */
  fields: { key: string; label: string; type?: string; dir?: "ltr" | "rtl" }[];
  submitLabel?: string;
  onBack: () => void;
  onSubmit: (values: Record<string, string>) => Promise<void>;
  isPending?: boolean;
  fieldError?: string;
  submitError?: string;
}) {
  const [values, setValues] = useRecordFromFields(fields);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmit(values);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">{title}</h1>
        <button type="button" onClick={onBack} className={SECONDARY}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5m7-7l-7 7 7 7" />
          </svg>
          بازگشت
        </button>
      </div>

      <div className={PANEL + " flex flex-col gap-3 p-5"}>
        {fields.map((f) => (
          <label key={f.key} className="block">
            <span className="mb-1.5 block text-sm text-ink-secondary dark:text-gray-300">{f.label}</span>
            <input
              type={f.type ?? "text"}
              dir={f.dir}
              value={values[f.key] ?? ""}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
              className={INPUT}
            />
          </label>
        ))}

        {fieldError && <p className="text-sm text-danger">{fieldError}</p>}
        {submitError && <p className="text-sm text-danger">{submitError}</p>}

        <button
          type="submit"
          disabled={isPending}
          className="h-12 w-full rounded-2xl bg-brand text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
        >
          {isPending ? "..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

function useRecordFromFields(fields: { key: string }[]) {
  const init: Record<string, string> = {};
  for (const f of fields) init[f.key] = "";
  return useState(init);
}
