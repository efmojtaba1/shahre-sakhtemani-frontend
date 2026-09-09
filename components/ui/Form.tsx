"use client";

/**
 * Form primitives — الگوی کافیشاپ (دارک/لایت هماهنگ با سایدبار).
 * همه فرم‌های پروژه از این‌ها استفاده کنند تا تم یکدست بماند.
 */
import type { ReactNode } from "react";

export const FORM_CARD =
  "rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800";

export const FORM_INPUT =
  "h-12 w-full rounded-2xl border border-gray-200/80 bg-white/95 px-4 text-sm text-ink outline-none transition placeholder:text-ink-faint focus:border-brand/60 focus:shadow-[inset_0_0_0_2px_rgba(90,87,214,0.3)] dark:border-white/10 dark:bg-zinc-800/95 dark:text-gray-200 dark:placeholder:text-zinc-500";

export const FORM_LABEL =
  "mb-1.5 block text-sm text-ink-secondary dark:text-gray-300";

export const FORM_PRIMARY_BTN =
  "h-12 w-full rounded-2xl bg-brand text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60";

export const FORM_SECONDARY_BTN =
  "flex h-10 items-center gap-2 rounded-xl border border-gray-200/80 px-4 text-xs font-bold text-ink-secondary transition hover:border-brand/40 hover:text-brand dark:border-white/10 dark:text-gray-300";

export const FORM_SUCCESS_BTN =
  "h-12 w-full rounded-2xl bg-success text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60";

export function TextField({
  label,
  hint,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className={FORM_LABEL}>{label}</span>
      <input {...props} className={FORM_INPUT + " " + (props.className ?? "")} />
      {hint && <span className="mt-1 block text-[11px] text-ink-muted">{hint}</span>}
    </label>
  );
}

export function TextAreaField({
  label,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="block">
      <span className={FORM_LABEL}>{label}</span>
      <textarea {...props} className={FORM_INPUT + " h-auto py-3 " + (props.className ?? "")} />
    </label>
  );
}

export function FileField({
  label,
  preview,
  hint,
  onChange,
  accept,
}: {
  label: string;
  preview?: string | null;
  hint?: string;
  onChange: (f: File | null) => void;
  accept?: string;
}) {
  return (
    <div>
      <span className={FORM_LABEL}>{label}</span>
      {preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="پیش‌نمایش" className="mb-2 h-24 rounded-xl object-cover" />
      )}
      <input
        type="file"
        accept={accept}
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
        className={FORM_INPUT + " h-12 py-2.5 file:me-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"}
      />
      {hint && <span className="mt-1 block text-[11px] text-ink-muted">{hint}</span>}
    </div>
  );
}

export function FormActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2 pt-1">{children}</div>;
}
