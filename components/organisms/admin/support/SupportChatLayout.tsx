"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { MessengerAvatar } from "@/components/molecules/admin/MessengerAvatar";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useRtlTextField } from "@/hooks/use-rtl-text-field";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toPersianDigits } from "@/lib/i18n/format";

export interface SupportEntry {
  key: string;
  name: string;
  /** null یعنی بدون نشان پیام‌رسان (تیکت/پیام تماس/کاربر سایت) */
  platform?: string | null;
  last?: string | null;
  at?: string | null;
  unread?: number;
  source?: "site" | "messaging" | "ticket" | "contact" | string;
  id?: number;
}

export interface SupportBubble {
  key: string;
  out: boolean;
  body: string;
  at?: string | null;
  status?: string;
  error?: string | null;
}

/** آیکون «پیام خوانده‌شده» — جای خالی پنجرهٔ گفتگو وقتی هنوز کاربری انتخاب نشده */
function MessageSeenIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path
          strokeWidth="1.5"
          d="M12 3.25c4.85 0 8.75 3.5 8.75 7.85s-3.9 7.85-8.75 7.85c-1.1 0-2.15-.18-3.1-.5L4.6 20c-.6.2-1.15-.4-.9-.95l1.2-2.9c-1-1.4-1.65-3.15-1.65-5.05c0-4.35 3.9-7.85 8.75-7.85"
        />
        <path strokeWidth="2" d="M8 11.1h.01m3.99 0h.01m3.99 0h.01" />
      </g>
    </svg>
  );
}

const timeOf = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })
    : "";

interface SupportComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  pending?: boolean;
  error?: string | null;
  placeholder?: string;
}

/** ورودی پاسخ — همان ظاهر چت زنده (RTL هوشمند + Enter برای ارسال) */
function SupportComposer({
  value,
  onChange,
  onSubmit,
  pending,
  error,
  placeholder = "پاسخ خود را بنویسید…",
}: SupportComposerProps) {
  const {
    ref: textareaRef,
    dir: textareaDir,
    rtlClass,
    rtlListenerProps,
    wrapOnChange,
    wrapOnFocus,
  } = useRtlTextField<HTMLTextAreaElement>("rtl", "rtl", value);

  return (
    <div className="border-t border-border-subtle p-2.5 dark:border-white/10">
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          dir={textareaDir}
          rows={1}
          value={value}
          placeholder={placeholder}
          onChange={wrapOnChange((e) => onChange(e.target.value))}
          onFocus={wrapOnFocus()}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit();
            }
          }}
          className={`max-h-28 min-h-10 flex-1 resize-none rounded-xl bg-field px-3 py-2.5 text-sm text-ink outline-none ${rtlClass}`}
          {...rtlListenerProps}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={!value.trim() || pending}
          aria-label="ارسال"
          className="badge-center flex h-10 w-10 shrink-0 rounded-full bg-brand text-white hover:bg-brand-dark disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
            <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        </button>
      </div>
      {error && <p className="mt-1.5 px-1 text-[11px] text-danger">{error}</p>}
    </div>
  );
}

interface SupportChatLayoutProps {
  entries: SupportEntry[];
  entriesLoading?: boolean;
  emptyListText?: string;
  /** نوار فیلتر/ابزار بالای فهرست (اختیاری) */
  listHeader?: ReactNode;
  /** حروف آواتار کمی بالاتر (فقط چت زنده — نشان پیام‌رسان روی حروف نیفتد) */
  liftAvatarInitial?: boolean;
  selectedKey: string | null;
  onSelect: (entry: SupportEntry) => void;
  bubbles: SupportBubble[];
  threadLoading?: boolean;
  threadError?: boolean;
  emptyThreadText?: string;
  threadHeader?: ReactNode;
  composer: SupportComposerProps;
}

/**
 * چیدمان مشترک پشتیبانی: فهرست مکالمه‌ها + پنجرهٔ گفتگو + فرم پاسخ.
 * تیکت‌ها و پیام‌های تماس هم دقیقاً همین چیدمان را دارند؛ فقط بدون نشان پیام‌رسان.
 */
export function SupportChatLayout({
  entries,
  entriesLoading,
  emptyListText = "هنوز مکالمه‌ای وجود ندارد.",
  listHeader,
  liftAvatarInitial = false,
  selectedKey,
  onSelect,
  bubbles,
  threadLoading,
  threadError,
  emptyThreadText = "این مکالمه پیامی ندارد.",
  threadHeader,
  composer,
}: SupportChatLayoutProps) {
  const { locale } = useLocale();
  const listRef = useRef<HTMLDivElement>(null);
  const [stickBottom, setStickBottom] = useState(true);

  const onThreadScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setStickBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [selectedKey]);

  useEffect(() => {
    const el = listRef.current;
    if (el && stickBottom) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [bubbles.length, stickBottom]);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
      {/* ── فهرست ── */}
      <div className="flex min-h-0 w-full shrink-0 flex-col border-b border-border-subtle max-lg:h-[38%] lg:w-80 lg:border-b-0 lg:border-e dark:border-white/10">
        {listHeader}
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {entriesLoading && entries.length === 0 ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-lavender/50" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-ink-muted dark:text-zinc-400">
              <span className="text-3xl">📭</span>
              <p className="text-xs">{emptyListText}</p>
            </div>
          ) : (
            entries.map((e) => (
              <button
                key={e.key}
                type="button"
                onClick={() => {
                  onSelect(e);
                  setStickBottom(true);
                }}
                className={`mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors ${
                  selectedKey === e.key
                    ? "bg-field dark:bg-white/10"
                    : "hover:bg-surface-muted dark:hover:bg-white/5"
                }`}
              >
                <MessengerAvatar name={e.name} platform={e.platform} size={36} liftInitial={liftAvatarInitial} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-xs font-bold text-ink dark:text-zinc-100">
                      {e.name}
                    </span>
                    <span className="num shrink-0 text-[10px] text-ink-faint dark:text-zinc-500">
                      {timeOf(e.at)}
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate text-[11px] text-ink-muted dark:text-zinc-400">
                      {e.last ?? "—"}
                    </span>
                    {(e.unread ?? 0) > 0 && (
                      <span className="badge-center min-w-4 rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                        {locale === "fa" ? toPersianDigits(String(e.unread)) : e.unread}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            ))
          )}
        </div>
      </div>

      {/* ── پنجرهٔ گفتگو ── */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {selectedKey == null ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-ink-muted dark:text-zinc-400">
            <MessageSeenIcon className="h-10 w-10" />
            <p className="text-xs">یک مورد را از فهرست انتخاب کنید</p>
          </div>
        ) : (
          <>
            {threadHeader}
            <div
              ref={listRef}
              onScroll={onThreadScroll}
              className="messaging-thread no-scrollbar flex-1 space-y-1.5 overflow-y-auto p-4"
            >
              {bubbles.length === 0 ? (
                threadLoading ? (
                  <AdminLoadingState className="h-full" />
                ) : (
                  <p className="py-8 text-center text-xs text-ink-muted dark:text-zinc-400">
                    {threadError ? "دریافت پیام‌ها ناموفق بود." : emptyThreadText}
                  </p>
                )
              ) : (
                bubbles.map((b) => (
                  <div key={b.key} className={`flex ${b.out ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 shadow-sm sm:max-w-[70%] ${
                        b.out
                          ? `rounded-tl-sm ${
                              b.status === "failed"
                                ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
                                : "bg-brand text-white"
                            }`
                          : "rounded-tr-sm bg-white text-ink-secondary dark:bg-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      <p className="whitespace-pre-line break-words">{b.body}</p>
                      <span
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          b.out && b.status !== "failed" ? "text-white/70" : "text-ink-faint"
                        }`}
                      >
                        <span className="num">{timeOf(b.at)}</span>
                        {b.out && b.status && (
                          <span title={b.error ?? undefined}>
                            {b.status === "sent" ? "✓✓" : b.status === "failed" ? "⚠" : "🕓"}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {!stickBottom && (
              <button
                type="button"
                onClick={() => {
                  const el = listRef.current;
                  if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                }}
                className="absolute bottom-20 left-1/2 z-10 -translate-x-1/2 rounded-full bg-brand px-3 py-1.5 text-[11px] font-bold text-white shadow-lg"
              >
                آخرین پیام‌ها ↓
              </button>
            )}

            <SupportComposer {...composer} />
          </>
        )}
      </div>
    </div>
  );
}
