"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LOADER_RING_CLASS } from "@/lib/loading-indicator";

/**
 * Bottom sheet per Figma auth frames:
 * rounded-t-3xl white sheet on dimmed backdrop, drag-handle pill at top,
 * close X + optional back arrow, Morabba indigo title.
 */
export function AuthSheet({
  title,
  onBack,
  onClose,
  children,
  className,
}: {
  title: string;
  onBack?: () => void;
  onClose?: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="auth-desktop-center fixed inset-0 z-50 flex items-end justify-center">
      <div className="absolute inset-0 cursor-pointer bg-black/85 backdrop-blur-[1px]" onClick={onClose} />
      <div
        className={cn(
          // no-scroll sheet: fit content, clamp to viewport, compact paddings
          "relative flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[28px] bg-white px-6 pb-4 pt-2",
          className,
        )}
      >
        {/* scrollable content area only if it ever exceeds the sheet — بدون نوار اسکرول (قانون کاربر) */}
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div className="mx-auto mb-2 h-1.5 w-24 shrink-0 rounded-full bg-handle" />

          {/* header */}
          <div className="relative mb-4 flex shrink-0 items-center justify-center py-1">
            {onClose && (
              <button
                onClick={onClose}
                aria-label="بستن"
                className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-ink-secondary"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
            <h1 className="font-display text-2xl text-title-indigo">{title}</h1>
            {onBack && (
              <button
                onClick={onBack}
                aria-label="بازگشت"
                className="absolute left-0 top-1/2 -translate-y-1/2 p-2 text-ink-secondary"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M15 5l-7 7 7 7" />
                </svg>
              </button>
            )}
          </div>

          {children}

          <div className="mx-auto mt-4 h-1.5 w-24 shrink-0 rounded-full bg-handle" />
        </div>
      </div>
    </div>
  );
}

/** Labeled field per Figma: label right-aligned above lavender rounded input */
export function Field({
  label,
  error,
  className,
  ...props
}: {
  label: string;
  error?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("w-full", className)}>
      <label className="mb-2 block text-right text-sm text-ink-secondary">
        {label} :
      </label>
      <input
        className={cn(
          "h-14 w-full rounded-2xl bg-field px-5 text-base font-medium text-brand outline-none transition-colors",
          "focus:bg-field-focus",
          props.dir === "ltr" && "text-left",
          error && "ring-2 ring-danger",
        )}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
}

/** Primary pill button (ورود / ادامه / ثبت نام) */
export function PrimaryButton({
  children,
  className,
  loading,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      disabled={props.disabled || loading}
      className={cn(
        "h-14 w-full rounded-2xl bg-brand text-lg font-bold text-white transition-colors",
        "hover:bg-brand-dark disabled:opacity-60",
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="ml-2 inline-block size-5 animate-spin rounded-full border-2 border-white border-t-transparent align-middle" />
      )}
      {children}
    </button>
  );
}

/** Ghost outline button (ادامه با حساب گوگل / ورود با OTP) */
export function GhostButton({
  children,
  className,
  loading,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return (
    <button
      disabled={props.disabled || loading}
      className={cn(
        "flex h-14 w-full items-center justify-center gap-3 rounded-2xl border border-brand/70 bg-white",
        "text-lg font-bold text-brand transition-colors hover:bg-brand/5",
        className,
      )}
      {...props}
    >
      {loading && (
        <span className={`inline-block size-5 border-2 ${LOADER_RING_CLASS}`} />
      )}
      {children}
    </button>
  );
}

/** 4-digit OTP input boxes per Figma (first box outlined = focused) */
export function OtpInput({
  length = 4,
  value,
  onChange,
}: {
  length?: number;
  value: string;
  onChange: (v: string) => void;
}) {
  const [focusIdx, setFocusIdx] = useState(0);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    refs.current[0]?.focus();
  }, []);

  const handle = (i: number, ch: string) => {
    const digits = ch.replace(/\D/g, "");
    if (!digits) return;
    const next = (value.slice(0, i) + digits + value.slice(i + digits.length)).slice(0, length);
    onChange(next);
    setFocusIdx(Math.min(next.length, length - 1));
    refs.current[Math.min(next.length, length - 1)]?.focus();
  };

  return (
    <div dir="ltr" className="flex items-center justify-center gap-4">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          inputMode="numeric"
          maxLength={1}
          value={value[i] ?? ""}
          onFocus={() => setFocusIdx(i)}
          onChange={(e) => handle(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              const next = value.slice(0, i);
              onChange(next);
              setFocusIdx(Math.max(0, i - 1));
              refs.current[Math.max(0, i - 1)]?.focus();
            }
          }}
          className={cn(
            "size-14 rounded-2xl bg-field text-center text-xl font-bold text-brand outline-none",
            "focus:ring-2 focus:ring-brand/50",
            i === focusIdx ? "ring-2 ring-ink-faint" : "ring-1 ring-inset ring-border-subtle",
          )}
        />
      ))}
    </div>
  );
}

/** mm:ss countdown — 01:59 style, indigo */
export function Countdown({
  seconds,
  onDone,
  prefix = "تا ارسال مجدد کد",
}: {
  seconds: number;
  onDone?: () => void;
  prefix?: string;
}) {
  const [left, setLeft] = useState(seconds);
  // ریست شمارنده وقتی seconds تغییر می‌کند — adjust-state-during-render (بجای setState همگام در effect)
  const [prevSeconds, setPrevSeconds] = useState(seconds);
  if (seconds !== prevSeconds) {
    setPrevSeconds(seconds);
    setLeft(seconds);
  }
  useEffect(() => {
    if (left <= 0) {
      onDone?.();
      return;
    }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");

  return (
    <div className="flex items-center justify-center gap-3 text-base">
      {left > 0 ? (
        <>
          <span className="num font-bold text-brand">{mm}:{ss}</span>
          <span className="text-ink-secondary">{prefix}</span>
        </>
      ) : null}
    </div>
  );
}

/** ثبت‌نام footer note — متن مصوب کاربر (۱۴۰۵/۰۶/۲۳): «ورود یا ثبت نام شما به منزله پذیرش قوانین شهر ساختمانی است.» */
export function TermsNote({ onTerms }: { onTerms?: () => void }) {
  return (
    <p className="text-center text-sm leading-7 text-ink-secondary">
      ورود یا ثبت نام شما به منزله پذیرش{" "}
      <button onClick={onTerms} className="font-bold text-brand underline">
        قوانین
      </button>{" "}
      شهر ساختمانی است.
    </p>
  );
}

/** Google G icon */
export function GoogleIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.2 3.7-8.6z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5.1L1.3 17.2C3.3 21.2 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3L1.3 6.8C.5 8.4 0 10.1 0 12s.5 3.6 1.3 5.2l3.9-2.9z" />
      <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.8 1.3 6.8l3.9 2.9c.9-3 3.6-5 6.8-5z" />
    </svg>
  );
}
