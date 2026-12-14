"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MessengerAvatar } from "@/components/molecules/admin/MessengerAvatar";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useRtlTextField } from "@/hooks/use-rtl-text-field";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toPersianDigits } from "@/lib/i18n/format";
import { appToast } from "@/lib/toast";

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

/** متادیتای پیوست پیام (فایل روی سرور، مسیر نسبی در دیتابیس) */
export interface SupportAttachmentMeta {
  path?: string | null;
  url?: string | null;
  name?: string | null;
  mime?: string | null;
  type?: string | null;
}

export interface SupportBubble {
  key: string;
  /** شناسه پیام در سرور — بدون آن ویرایش/حذف ممکن نیست */
  id?: number;
  out: boolean;
  body: string;
  at?: string | null;
  status?: string;
  error?: string | null;
  edited?: boolean;
  attachment?: SupportAttachmentMeta | null;
  /** پیوست‌های اضافی همان پیام (پیام‌رسان‌ها می‌توانند چند فایل بفرستند) */
  attachments?: SupportAttachmentMeta[] | null;
  /** پیوست در حال آپلود (حباب موقت) */
  uploading?: boolean;
  /** درصد آپلود پیوست */
  progress?: number | null;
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

/** آیکون گیره کاغذ (پیوست) */
function AttachIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M38.937 9.487c-3.664-3.901-9.833-3.987-13.604-.189L6.137 28.63a1.25 1.25 0 0 1-1.774-1.761L23.559 7.537c4.768-4.802 12.567-4.694 17.2.239c4.434 4.72 4.303 12.114-.296 16.674L22.97 41.802a7.59 7.59 0 0 1-9.741.798c-3.885-2.762-4.293-8.379-.847-11.672l15.255-14.582a1.25 1.25 0 0 1 1.728 1.807L14.108 32.735a5.09 5.09 0 1 0 7.1 7.292l17.495-17.352a9.457 9.457 0 0 0 .234-13.188"
      />
    </svg>
  );
}

/** آیکون ایموجی */
function EmojiIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <g fill="currentColor">
        <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
        <path d="M4.285 9.567a.5.5 0 0 1 .683.183A3.5 3.5 0 0 0 8 11.5a3.5 3.5 0 0 0 3.032-1.75a.5.5 0 1 1 .866.5A4.5 4.5 0 0 1 8 12.5a4.5 4.5 0 0 1-3.898-2.25a.5.5 0 0 1 .183-.683M7 6.5C7 7.328 6.552 8 6 8s-1-.672-1-1.5S5.448 5 6 5s1 .672 1 1.5m4 0c0 .828-.448 1.5-1 1.5s-1-.672-1-1.5S9.448 5 10 5s1 .672 1 1.5" />
      </g>
    </svg>
  );
}

/** ایموجی‌های پرکاربرد پنل */
const EMOJIS = [
  "😀", "😄", "😁", "😊", "🙂", "😉", "😍", "😘", "😎", "🤔",
  "😐", "😢", "😡", "👍", "👎", "👌", "🙏", "👏", "💪", "❤️",
  "🔥", "✅", "❌", "⚠️", "📌", "📎", "📷", "🎉", "🎁", "💰",
  "📦", "🚚", "⏰", "📅", "📞", "✉️", "💬", "🛠", "⭐", "🚀",
];

const timeOf = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })
    : "";

/** آیکون وضعیت پیام: یک تیک ارسال، دو تیک خوانده‌شدن */
function StatusTick({ status, error }: { status?: string; error?: string | null }) {
  if (!status) return null;
  return (
    <span title={error ?? undefined} className="flex items-center">
      {status === "read" ? (
        <ReadCheckIcon className="h-3.5 w-3.5" />
      ) : status === "sent" || status === "delivered" ? (
        <SentCheckIcon className="h-3.5 w-3.5" />
      ) : status === "failed" ? (
        "⚠"
      ) : (
        "🕓"
      )}
    </span>
  );
}

/** لودینگ دایره‌ای با درصد (برای آپلود پیوست) */
function CircleProgress({ value, className }: { value: number; className?: string }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, value));
  return (
    <svg viewBox="0 0 36 36" className={className} aria-label={`${Math.round(pct)}%`}>
      <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="3" />
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c - (c * pct) / 100}
        transform="rotate(-90 18 18)"
      />
    </svg>
  );
}

/** آیکون تیک ارسال (checkmark) */
function SentCheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" width="1em" height="1em" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M23.078 48.027c1.008 0 1.805-.445 2.367-1.312L47.594 11.84c.422-.68.61-1.195.61-1.735c0-1.289-.868-2.132-2.157-2.132c-.914 0-1.453.304-2.016 1.195L22.984 42.707L12.062 28.41c-.585-.82-1.148-1.148-2.015-1.148c-1.313 0-2.25.914-2.25 2.203c0 .539.234 1.148.68 1.71L20.64 46.669c.726.914 1.43 1.36 2.437 1.36"
      />
    </svg>
  );
}

/** آیکون تیک خوانده‌شدن (checkmark-done) */
function ReadCheckIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" width="1em" height="1em" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M4.5 27.289c.81 0 1.353.286 1.899.99l.117.159l10.922 14.296l1.13-1.802l2.775 3.534l-1.445 2.276c-.525.81-1.254 1.251-2.168 1.307l-.199.006c-.94 0-1.616-.388-2.292-1.183l-.145-.177L2.93 31.203c-.446-.562-.68-1.172-.68-1.71c0-1.29.938-2.204 2.25-2.204M51.5 8c1.289 0 2.156.844 2.156 2.133c0 .479-.148.94-.477 1.513l-.132.221l-22.149 34.875c-.562.867-1.359 1.313-2.367 1.313c-.94 0-1.616-.388-2.292-1.183l-.145-.177L13.93 31.203c-.446-.562-.68-1.172-.68-1.71c0-1.29.938-2.204 2.25-2.204c.81 0 1.353.286 1.899.99l.117.159l10.922 14.296L49.484 9.195C50.047 8.305 50.586 8 51.5 8m-11 0c1.289 0 2.156.844 2.156 2.133c0 .479-.148.94-.477 1.513l-.132.221l-14.613 23.009l-2.781-3.641l13.831-22.04c.525-.831 1.03-1.152 1.838-1.19z"
      />
    </svg>
  );
}

/** نوع رسانه از mime یا پسوند نام فایل (سرور قدیمی ممکن است mime ندهد) */
const mediaKind = (mime?: string | null, name?: string | null): "image" | "video" | "audio" | "file" => {
  const m = (mime ?? "").toLowerCase();
  if (m.startsWith("image/")) return "image";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("audio/")) return "audio";
  const ext = (name ?? "").split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg", "gif", "webp", "avif", "svg"].includes(ext)) return "image";
  if (["mp4", "webm", "mov", "m4v", "ogv"].includes(ext)) return "video";
  if (["mp3", "ogg", "wav", "m4a"].includes(ext)) return "audio";
  return "file";
};

const attachmentUrl = (a?: SupportAttachmentMeta | null) =>
  // فایل‌های ذخیره‌شده از مسیر هم‌مبدأ /uploads سرو می‌شوند (پروکسی next.config به
  // route عمومی API)؛ url سرور (APP_URL) ممکن است http یا اشتباه باشد و در صفحه
  // https بلاک شود. برای پیش‌نمایش محلی path ندارد و blob url استفاده می‌شود.
  a?.path ? `/uploads/${a.path}` : (a?.url ?? null);

interface SupportComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  pending?: boolean;
  error?: string | null;
  placeholder?: string;
  uploading?: boolean;
  /** پیوستی برای ارسال آماده است (برای فعال ماندن دکمه ارسال) */
  hasAttachment?: boolean;
  onPickFile?: (file: File) => void;
  /** حالت ویرایش پیام انتخاب‌شده */
  editing?: boolean;
  onCancelEdit?: () => void;
}

/** ورودی پاسخ — همان ظاهر چت زنده (RTL هوشمند + Enter برای ارسال) */
function SupportComposer({
  value,
  onChange,
  onSubmit,
  pending,
  error,
  placeholder = "پاسخ خود را بنویسید…",
  uploading,
  hasAttachment,
  onPickFile,
  editing,
  onCancelEdit,
}: SupportComposerProps) {
  const {
    ref: textareaRef,
    dir: textareaDir,
    rtlClass,
    rtlListenerProps,
    wrapOnChange,
    wrapOnFocus,
  } = useRtlTextField<HTMLTextAreaElement>("rtl", "rtl", value);
  const fileRef = useRef<HTMLInputElement>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const emojiBtnRef = useRef<HTMLButtonElement>(null);
  const emojiPanelRef = useRef<HTMLDivElement>(null);
  const [emojiRect, setEmojiRect] = useState<{ bottom: number; left: number } | null>(null);

  // پنل ایموجی در پورتال و با position:fixed رندر می‌شود؛ چون فیلد پیام
  // overflow-hidden دارد، پنل absolute داخلش بریده می‌شد و زیر المان‌های صفحه
  // می‌افتاد. مختصات از خود دکمه گرفته می‌شود و چون کامپوزر پایین صفحه است،
  // پنل رو به بالا باز می‌شود.
  const updateEmojiRect = useCallback(() => {
    const btn = emojiBtnRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const PANEL_WIDTH = 208; // w-52
    setEmojiRect({
      bottom: window.innerHeight - r.top + 6,
      left: Math.max(8, Math.min(r.left, window.innerWidth - PANEL_WIDTH - 8)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!emojiOpen) return;
    updateEmojiRect();
    window.addEventListener("resize", updateEmojiRect);
    window.addEventListener("scroll", updateEmojiRect, true);
    return () => {
      window.removeEventListener("resize", updateEmojiRect);
      window.removeEventListener("scroll", updateEmojiRect, true);
    };
  }, [emojiOpen, updateEmojiRect]);

  // بستن با کلیک بیرون؛ پنل در پورتال است، پس هم دکمه و هم خود پنل چک می‌شوند.
  useEffect(() => {
    if (!emojiOpen) return;
    function onDocMouseDown(e: MouseEvent) {
      const target = e.target as Node;
      if (emojiBtnRef.current?.contains(target)) return;
      if (emojiPanelRef.current?.contains(target)) return;
      setEmojiOpen(false);
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [emojiOpen]);

  const insertEmoji = (emoji: string) => {
    const el = textareaRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    onChange(value.slice(0, start) + emoji + value.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const hasAttach = Boolean(onPickFile);

  return (
    <div className="border-t border-border-subtle p-2.5 dark:border-white/10">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 overflow-hidden rounded-xl bg-field dark:bg-white/10">
          <div className="relative">
          <textarea
            ref={textareaRef}
            dir={textareaDir}
            rows={1}
            value={value}
            placeholder={placeholder}
            onChange={wrapOnChange((e) => onChange(e.target.value))}
            onFocus={wrapOnFocus()}
            onKeyDown={(e) => {
              if (e.key === "Escape" && editing && onCancelEdit) {
                e.preventDefault();
                onCancelEdit();
                return;
              }
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                onSubmit();
              }
            }}
            className={`block max-h-28 min-h-10 w-full resize-none bg-transparent px-3 py-2.5 text-sm leading-5 text-ink outline-none dark:text-zinc-100 ${hasAttach ? "pe-[72px]" : ""} ${rtlClass}`}
            {...rtlListenerProps}
          />
          {hasAttach && (
            <div className="absolute top-1/2 left-2 flex -translate-y-1/2 items-center gap-1">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z,.txt,.csv,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onPickFile?.(file);
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading || pending}
                aria-label="پیوست فایل"
                title="پیوست عکس، ویدیو یا فایل"
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-black/5 hover:text-brand disabled:opacity-50 dark:hover:bg-white/10"
              >
                {uploading ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <AttachIcon className="h-4 w-4" />
                )}
              </button>
              <div className="relative">
                <button
                  ref={emojiBtnRef}
                  type="button"
                  onClick={() => setEmojiOpen((v) => !v)}
                  aria-label="درج ایموجی"
                  title="ایموجی"
                  aria-expanded={emojiOpen}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-ink-muted hover:bg-black/5 hover:text-brand dark:hover:bg-white/10"
                >
                  <EmojiIcon className="h-4 w-4" />
                </button>
                {emojiOpen &&
                  emojiRect &&
                  typeof document !== "undefined" &&
                  createPortal(
                    <div
                      ref={emojiPanelRef}
                      style={{ bottom: emojiRect.bottom, left: emojiRect.left }}
                      className="fixed z-[200] grid w-52 grid-cols-8 gap-0.5 rounded-xl border border-border-subtle bg-white p-1.5 shadow-xl dark:border-white/10 dark:bg-zinc-800"
                    >
                      {EMOJIS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => insertEmoji(emoji)}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-sm hover:bg-field dark:hover:bg-white/10"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>,
                    document.body
                  )}
              </div>
            </div>
          )}
          </div>
        </div>
        <button
          type="button"
          onClick={onSubmit}
          disabled={(!value.trim() && !hasAttachment) || pending || uploading}
          aria-label={editing ? "ذخیره ویرایش" : "ارسال"}
          className="badge-center flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand leading-none text-white hover:bg-brand-dark disabled:opacity-50"
        >
          {editing ? (
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
              <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
              <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
            </svg>
          )}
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
  /** ویرایش پیام (فقط پیام‌هایی که id دارند) */
  onEditBubble?: (bubble: SupportBubble) => void;
  /** حذف پیام (فقط پیام‌هایی که id دارند) */
  onDeleteBubble?: (bubble: SupportBubble) => void;
  /** حباب موقت پیوست انتخاب‌شده (تا قبل از ارسال) در انتهای گفتگو */
  pendingBubble?: SupportBubble | null;
  /** حذف پیوست انتخاب‌شده */
  onCancelPending?: () => void;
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
  onEditBubble,
  onDeleteBubble,
  pendingBubble,
  onCancelPending,
}: SupportChatLayoutProps) {
  const { locale } = useLocale();
  const listRef = useRef<HTMLDivElement>(null);
  const [stickBottom, setStickBottom] = useState(true);
  // منوی پیام (راست‌کلیک / لمس طولانی) با مختصات کلیک
  const [menu, setMenu] = useState<{ key: string; bubble: SupportBubble; x: number; y: number } | null>(null);
  const pressTimer = useRef<number | null>(null);
  const pressStart = useRef<{ x: number; y: number } | null>(null);

  // خطای دریافت گفتگو یک‌بار به‌صورت toast اعلام شود (متن حالت خالی هم می‌ماند)
  useEffect(() => {
    if (threadError) appToast.error("دریافت پیام‌ها ناموفق بود.");
  }, [threadError]);

  const cancelPress = useCallback(() => {
    if (pressTimer.current != null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    pressStart.current = null;
  }, []);

  const openMenu = useCallback((bubble: SupportBubble, x: number, y: number) => {
    // انتخاب متن ناشی از لمس طولانی پاک شود
    window.getSelection()?.removeAllRanges();
    // منو داخل کادر دید بماند
    setMenu({
      key: bubble.key,
      bubble,
      x: Math.min(x, Math.max(8, window.innerWidth - 190)),
      y: Math.min(y, Math.max(8, window.innerHeight - 140)),
    });
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(null);
          }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu]);

  useEffect(() => cancelPress, [cancelPress]);

  const onThreadScroll = useCallback(() => {
    setMenu(null);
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
  }, [bubbles.length, pendingBubble?.key, pendingBubble?.uploading, stickBottom]);

  // داده‌های حباب موقت پیوست (بدون IIFE تا قواعد hooks رعایت شود)
  const pendingUrl = attachmentUrl(pendingBubble?.attachment);
  const pendingKind = mediaKind(pendingBubble?.attachment?.mime, pendingBubble?.attachment?.name);
  const pendingIsMedia =
    Boolean(pendingUrl) && (pendingKind === "image" || pendingKind === "video");
  const canActPending = onCancelPending != null;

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
                  setMenu(null);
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
                    <span className="shrink-0 font-sans text-[11px] font-medium text-ink-secondary dark:text-zinc-400">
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
                bubbles.map((b) => {
                  const url = attachmentUrl(b.attachment);
                  const mime = b.attachment?.mime ?? "";
                  const kind = mediaKind(mime, b.attachment?.name);
                  const isMedia = Boolean(url) && (kind === "image" || kind === "video");
                  // پیوست‌های دوم به بعد؛ اولی همان attachment اصلی است
                  const extraAttachments = b.attachments ?? [];
                  // عکس/ویدیو بدون متن: فقط خود رسانه، بدون قاب و پس‌زمینه
                  const mediaOnly = isMedia && !b.body && extraAttachments.length === 0;
                  // فقط پیام خود فرستنده قابل ویرایش/حذف است، نه پیام دریافتی
                  const canAct =
                    b.out && b.id != null && (onEditBubble != null || onDeleteBubble != null);
                  return (
                    <div
                      key={b.key}
                      className={`flex [-webkit-touch-callout:none] ${b.out ? "justify-end" : "justify-start"}`}
                      onContextMenu={(e) => {
                        if (!canAct) return;
                        e.preventDefault();
                        cancelPress();
                        openMenu(b, e.clientX, e.clientY);
                      }}
                      onPointerDown={(e) => {
                        if (!canAct || e.button !== 0) return;
                        cancelPress();
                        pressStart.current = { x: e.clientX, y: e.clientY };
                        pressTimer.current = window.setTimeout(() => {
                          pressTimer.current = null;
                          if (pressStart.current) openMenu(b, pressStart.current.x, pressStart.current.y);
                        }, 500);
                      }}
                      onPointerMove={(e) => {
                        const s = pressStart.current;
                        if (s && (Math.abs(e.clientX - s.x) > 10 || Math.abs(e.clientY - s.y) > 10)) cancelPress();
                      }}
                      onPointerUp={cancelPress}
                      onPointerLeave={cancelPress}
                      onPointerCancel={cancelPress}
                    >
                      {mediaOnly ? (
                        <div className="relative max-w-[85%] overflow-hidden rounded-2xl sm:max-w-[70%]">
                          {kind === "image" ? (
                            <a href={url!} target="_blank" rel="noreferrer">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={url!}
                                alt={b.attachment?.name ?? "پیوست"}
                                className="max-h-48 max-w-full object-cover"
                              />
                            </a>
                          ) : (
                            <video
                              src={url!}
                              controls
                              playsInline
                              preload="metadata"
                              className="max-h-48 max-w-full"
                            />
                          )}
                          <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-medium text-white">
                            <span className="font-sans">{timeOf(b.at)}</span>
                            {b.out && <StatusTick status={b.status} error={b.error} />}
                          </span>
                        </div>
                      ) : (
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
                        {b.attachment && url && (
                          <div className="mb-1">
                            {isMedia ? (
                              <a href={url} target="_blank" rel="noreferrer">
                                {kind === "video" ? (
                                  <video
                                    src={url}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="max-h-40 max-w-full rounded-lg"
                                  />
                                ) : (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={url}
                                    alt={b.attachment.name ?? "پیوست"}
                                    className="max-h-40 max-w-full rounded-lg"
                                  />
                                )}
                              </a>
                            ) : (
                              <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-1 rounded-lg bg-black/10 px-2 py-1 text-[11px] underline"
                              >
                                📎 {b.attachment.name ?? "دانلود پیوست"}
                              </a>
                            )}
                          </div>
                        )}
                        {extraAttachments.map((a, i) => {
                          const extraUrl = attachmentUrl(a);
                          if (!extraUrl) return null;
                          const extraIsMedia =
                            mediaKind(a.mime, a.name) === "image" ||
                            mediaKind(a.mime, a.name) === "video";
                          return (
                            <div key={`${b.key}-extra-${i}`} className="mb-1">
                              {extraIsMedia ? (
                                <a href={extraUrl} target="_blank" rel="noreferrer">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={extraUrl}
                                    alt={a.name ?? "پیوست"}
                                    className="max-h-40 max-w-full rounded-lg"
                                  />
                                </a>
                              ) : (
                                <a
                                  href={extraUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1 rounded-lg bg-black/10 px-2 py-1 text-[11px] underline"
                                >
                                  📎 {a.name ?? "دانلود پیوست"}
                                </a>
                              )}
                            </div>
                          );
                        })}
                        {b.body && <p className="whitespace-pre-line break-words">{b.body}</p>}
                        <span
                          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                            b.out && b.status !== "failed" ? "text-white/85" : "text-ink-muted"
                          }`}
                        >
                          {b.edited && <span>ویرایش‌شده</span>}
                          <span className="font-sans text-[11px] font-medium">{timeOf(b.at)}</span>
                          {b.out && <StatusTick status={b.status} error={b.error} />}
                        </span>
                      </div>
                      )}
                    </div>
                  );
                })
              )}

              {pendingBubble && (
                  <div
                    className="flex justify-end [-webkit-touch-callout:none]"
                    onContextMenu={(e) => {
                      if (!canActPending) return;
                      e.preventDefault();
                      cancelPress();
                      openMenu(pendingBubble, e.clientX, e.clientY);
                    }}
                    onPointerDown={(e) => {
                      if (!canActPending || e.button !== 0) return;
                      cancelPress();
                      pressStart.current = { x: e.clientX, y: e.clientY };
                      pressTimer.current = window.setTimeout(() => {
                        pressTimer.current = null;
                        if (pressStart.current) openMenu(pendingBubble, pressStart.current.x, pressStart.current.y);
                      }, 500);
                    }}
                    onPointerMove={(e) => {
                      const s = pressStart.current;
                      if (s && (Math.abs(e.clientX - s.x) > 10 || Math.abs(e.clientY - s.y) > 10)) cancelPress();
                    }}
                    onPointerUp={cancelPress}
                    onPointerLeave={cancelPress}
                    onPointerCancel={cancelPress}
                  >
                    {pendingIsMedia ? (
                      <div className="relative max-w-[85%] overflow-hidden rounded-2xl sm:max-w-[70%]">
                        {pendingKind === "image" ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={pendingUrl!}
                            alt={pendingBubble.attachment?.name ?? "پیوست"}
                            className="max-h-48 max-w-full object-cover"
                          />
                        ) : (
                          <video
                            src={pendingUrl!}
                            muted
                            playsInline
                            preload="metadata"
                            className="max-h-48 max-w-full"
                          />
                        )}
                        {pendingBubble.uploading ? (
                          <span
                            className="absolute inset-0 flex items-center justify-center bg-black/45"
                            aria-label="در حال آپلود"
                          >
                            <CircleProgress
                              value={pendingBubble.progress ?? 0}
                              className="h-10 w-10"
                            />
                          </span>
                        ) : (
                          <span
                            className={`absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium text-white ${
                              pendingBubble.status === "failed" ? "bg-red-600/90" : "bg-black/45"
                            }`}
                          >
                            {pendingBubble.status === "failed" ? "⚠ ارسال نشد" : "آماده ارسال"}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div
                        className={`flex max-w-[85%] items-center gap-2 rounded-2xl rounded-tl-sm px-3 py-2 text-[11px] text-white sm:max-w-[70%] ${
                          pendingBubble.status === "failed" ? "bg-red-600" : "bg-brand"
                        }`}
                      >
                        <span className="truncate">📎 {pendingBubble.attachment?.name ?? "پیوست"}</span>
                        {pendingBubble.uploading ? (
                          <CircleProgress
                            value={pendingBubble.progress ?? 0}
                            className="h-5 w-5 shrink-0"
                          />
                        ) : (
                          <span className="shrink-0 text-[10px] text-white/85">
                            {pendingBubble.status === "failed" ? "ارسال نشد" : "آماده ارسال"}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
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

      {/* منوی پیام — راست‌کلیک یا لمس طولانی */}
      {menu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setMenu(null);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu(null);
            }}
          />
          <div
            role="menu"
            dir="rtl"
            className="fixed z-50 min-w-[170px] overflow-hidden rounded-xl border border-border-subtle bg-white py-1 text-xs shadow-xl dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100"
            style={{ top: menu.y, left: menu.x }}
          >
            {menu.bubble.key !== "pending" && onEditBubble && (
              <button
                type="button"
                role="menuitem"
                className="block w-full cursor-pointer px-3 py-2 text-right hover:bg-black/5 dark:hover:bg-white/10"
                onClick={() => {
                  onEditBubble(menu.bubble);
                  setMenu(null);
                }}
              >
                ویرایش
              </button>
            )}
            {(menu.bubble.key === "pending" ? onCancelPending : onDeleteBubble) && (
              <button
                type="button"
                role="menuitem"
                className="block w-full cursor-pointer px-3 py-2 text-right text-red-500 hover:bg-black/5 dark:hover:bg-white/10"
                onClick={() => {
                  // بدون پیغام تایید: حذف فوری پیام یا پیوست
                  if (menu.bubble.key === "pending") onCancelPending?.();
                  else onDeleteBubble?.(menu.bubble);
                  setMenu(null);
                }}
              >
                حذف
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
