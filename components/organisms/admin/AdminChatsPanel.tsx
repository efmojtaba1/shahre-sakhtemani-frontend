"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import { messagingApi, type MessagingMessage } from "@/lib/api/messaging";
import { useRtlTextField } from "@/hooks/use-rtl-text-field";
import { MessengerAvatar } from "@/components/molecules/admin/MessengerAvatar";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { toPersianDigits } from "@/lib/i18n/format";

interface ChatUser {
  id: number;
  name?: string;
  display_name?: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
}
interface SiteConversation {
  user_id: number;
  user?: ChatUser | null;
  unread: number;
  last_message?: string | null;
  last_at?: string | null;
}
interface ChatMsg {
  id: number;
  body: string;
  sender_role: "user" | "admin" | string;
  created_at?: string;
}
interface SiteThread {
  data?: ChatMsg[];
  user?: ChatUser;
}

/** یک ردیف یکپارچه در فهرست: مکالمه کاربر سایت یا مکالمه پیام‌رسان */
interface Entry {
  key: string;
  source: "site" | "messaging";
  /** user_id برای سایت، conversation_id برای پیام‌رسان */
  id: number;
  name: string;
  /** null یعنی کاربر سایت */
  platform: string | null;
  last: string | null;
  at: string | null;
  unread: number;
}

interface BubbleItem {
  key: string;
  out: boolean;
  body: string;
  at?: string;
  status?: string;
  error?: string | null;
}

const nameOf = (u?: ChatUser | null) => {
  const full = [u?.first_name, u?.last_name].filter(Boolean).join(" ");
  return u?.display_name ?? (full || u?.name) ?? `کاربر #${u?.id ?? "?"}`;
};

const timeOf = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }) : "";

/**
 * ادمین — چت زنده یکپارچه (/admin/chats)
 * مکالمه کاربران سایت و پیام‌های همه پیام‌رسان‌ها در یک فهرست؛ پاسخ از همان‌جا به مسیر درست می‌رود.
 */
export function AdminChatsPanel() {
  const qc = useQueryClient();
  const { locale } = useLocale();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  /** آخرین مکالمهٔ انتخاب‌شده — اگر در یک دور پول موقتاً از فهرست غایب شود، پنجرهٔ چت خالی/فلش نشود */
  const [pinnedSel, setPinnedSel] = useState<Entry | null>(null);
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  // ── فهرست‌ها: سایت + پیام‌رسان‌ها ──
  const siteQ = useQuery({
    queryKey: ["admin-chats"],
    queryFn: async () =>
      (await queryFetch<{ data: SiteConversation[] }>("/backend/admin/chats")).data ?? [],
    refetchInterval: 30_000,
  });

  const msgQ = useQuery({
    queryKey: ["messaging-conversations"],
    queryFn: () => messagingApi.conversations({ per_page: 50 }),
    refetchInterval: 15_000,
  });

  const entries = useMemo<Entry[]>(() => {
    const list: Entry[] = [];
    for (const c of msgQ.data?.data ?? []) {
      const name = c.contact?.name?.trim() || (c.contact?.username ? `@${c.contact.username}` : `چت #${c.platform_chat_id}`);
      list.push({
        key: `msg-${c.id}`,
        source: "messaging",
        id: c.id,
        name,
        platform: c.channel?.platform ?? null,
        last: c.last_message?.body ?? (c.last_message ? `[${c.last_message.type}]` : null),
        at: c.last_message_at,
        unread: c.unread_count,
      });
    }
    for (const c of siteQ.data ?? []) {
      list.push({
        key: `site-${c.user_id}`,
        source: "site",
        id: c.user_id,
        name: nameOf(c.user),
        platform: null,
        last: c.last_message ?? null,
        at: c.last_at ?? null,
        unread: c.unread,
      });
    }
    return list.sort((a, b) => (b.at ?? "").localeCompare(a.at ?? ""));
  }, [siteQ.data, msgQ.data]);

  const selected = entries.find((e) => e.key === selectedKey) ?? null;
  const sel = selected ?? (selectedKey ? pinnedSel : null);

  // ── رشته پیام‌ها از منبع انتخاب‌شده ──
  const siteThread = useQuery({
    queryKey: ["admin-chat", sel?.source === "site" ? sel.id : null],
    queryFn: () => queryFetch<SiteThread>(`/backend/admin/chats/${sel && sel.source === "site" ? sel.id : 0}`),
    enabled: sel?.source === "site",
    refetchInterval: 15_000,
  });

  const msgThread = useQuery({
    queryKey: ["messaging-thread", sel?.source === "messaging" ? sel.id : null],
    queryFn: () => messagingApi.thread(sel && sel.source === "messaging" ? sel.id : 0),
    enabled: sel?.source === "messaging",
    refetchInterval: 10_000,
  });

  const threadLoading = sel?.source === "site" ? siteThread.isPending : msgThread.isPending;
  const threadError = sel?.source === "site" ? siteThread.isError : msgThread.isError;

  const bubbles = useMemo<BubbleItem[]>(() => {
    if (!sel) return [];
    if (sel.source === "site") {
      return (siteThread.data?.data ?? []).map((m) => ({
        key: `s-${m.id}`,
        out: m.sender_role === "admin",
        body: m.body,
        at: m.created_at,
        status: m.sender_role === "admin" ? "sent" : undefined,
      }));
    }
    const msgs: MessagingMessage[] = msgThread.data?.data.messages ?? [];
    return msgs.map((m) => ({
      key: `m-${m.id}`,
      out: m.direction === "outgoing",
      body: m.body ?? `[${m.type}]`,
      at: m.created_at,
      status: m.status,
      error: m.error,
    }));
  }, [sel, siteThread.data, msgThread.data]);

  // ── اسکرول: باز کردن مکالمه فوری به آخر، پیام تازه فقط وقتی کاربر پایین است و نرم ──
  // (پرش فوری به انتها در هر پیام جدید همان «فلش/رفرش» بود که دیده می‌شد)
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

  const {
    ref: textareaRef,
    dir: textareaDir,
    rtlClass,
    rtlListenerProps,
    wrapOnChange,
    wrapOnFocus,
  } = useRtlTextField<HTMLTextAreaElement>("rtl", "rtl", text);

  const send = useMutation({
    mutationFn: async () => {
      if (!sel) return;
      const body = text.trim();
      if (sel.source === "site") {
        await queryFetch(`/backend/admin/chats/${sel.id}`, {
          method: "POST",
          body: JSON.stringify({ body }),
        });
      } else {
        await messagingApi.reply(sel.id, body);
      }
    },
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["admin-chat"] });
      qc.invalidateQueries({ queryKey: ["messaging-thread"] });
      qc.invalidateQueries({ queryKey: ["admin-chats"] });
      qc.invalidateQueries({ queryKey: ["messaging-conversations"] });
    },
  });

  const submit = () => {
    if (!text.trim() || !sel || send.isPending) return;
    send.mutate();
  };

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] dark:border-white/10 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">چت زنده</h1>
        <Link
          href="/admin/inbox"
          aria-label="تنظیمات اتصال پیام‌رسان‌ها"
          title="تنظیمات اتصال پیام‌رسان‌ها"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-field text-ink-muted hover:text-ink dark:bg-white/10 dark:text-zinc-300 dark:hover:text-white"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z" />
          </svg>
        </Link>
      </div>

      <div className="flex min-h-[50vh] flex-1 flex-col overflow-hidden rounded-2xl border border-border-subtle lg:min-h-0 lg:flex-row dark:border-white/10">
        {/* ── فهرست یکپارچه مکالمه‌ها ── */}
        <div className="flex w-full shrink-0 flex-col border-b border-border-subtle lg:w-80 lg:border-b-0 lg:border-e dark:border-white/10">
          <div className="max-h-[65vh] flex-1 overflow-y-auto p-2 lg:max-h-none lg:min-h-0">
            {(siteQ.isPending || msgQ.isPending) && !siteQ.data && !msgQ.data ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-lavender/50" />
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-ink-muted dark:text-zinc-400">
                <span className="text-3xl">📭</span>
                <p className="text-xs">هنوز مکالمه‌ای وجود ندارد.</p>
              </div>
            ) : (
              entries.map((e) => {
                return (
                  <button
                    key={e.key}
                    type="button"
                    onClick={() => {
                      setSelectedKey(e.key);
                      setPinnedSel(e);
                      setStickBottom(true); // مکالمهٔ تازه از انتها باز شود
                    }}
                    className={`mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors ${
                      selectedKey === e.key
                        ? "bg-field dark:bg-white/10"
                        : "hover:bg-surface-muted dark:hover:bg-white/5"
                    }`}
                  >
                    <MessengerAvatar name={e.name} platform={e.platform} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-xs font-bold text-ink dark:text-zinc-100">{e.name}</span>
                        <span className="num shrink-0 text-[10px] text-ink-faint dark:text-zinc-500">{timeOf(e.at)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-ink-muted dark:text-zinc-400">{e.last ?? "—"}</span>
                        {e.unread > 0 && (
                          <span className="badge-center min-w-4 rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                            {locale === "fa" ? toPersianDigits(String(e.unread)) : e.unread}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── پنجره مکالمه ── */}
        <div className="relative flex min-h-[50vh] flex-1 flex-col lg:min-h-0">
          {sel == null ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-ink-muted dark:text-zinc-400">
              <span className="text-4xl">💬</span>
              <p className="text-xs">یک مکالمه را از فهرست انتخاب کنید</p>
            </div>
          ) : (
            <>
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
                      {threadError ? "دریافت پیام‌ها ناموفق بود." : "این مکالمه پیامی ندارد."}
                    </p>
                  )
                ) : (
                  bubbles.map((b) => (
                    <div key={b.key} className={`flex ${b.out ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 shadow-sm sm:max-w-[70%] ${
                          b.out
                            ? `rounded-tl-sm ${b.status === "failed" ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300" : "bg-brand text-white"}`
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

              <div className="border-t border-border-subtle p-2.5 dark:border-white/10">
                <div className="flex items-end gap-2">
                  <textarea
                    ref={textareaRef}
                    dir={textareaDir}
                    rows={1}
                    value={text}
                    placeholder="پاسخ خود را بنویسید…"
                    onChange={wrapOnChange((e) => setText(e.target.value))}
                    onFocus={wrapOnFocus()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        submit();
                      }
                    }}
                    className={`max-h-28 min-h-10 flex-1 resize-none rounded-xl bg-field px-3 py-2.5 text-sm text-ink outline-none ${rtlClass}`}
                    {...rtlListenerProps}
                  />
                  <button
                    type="button"
                    onClick={submit}
                    disabled={!text.trim() || send.isPending}
                    aria-label="ارسال"
                    className="badge-center flex h-10 w-10 shrink-0 rounded-full bg-brand text-white hover:bg-brand-dark disabled:opacity-50"
                  >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
                      <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
                    </svg>
                  </button>
                </div>
                {send.isError && (
                  <p className="mt-1.5 px-1 text-[11px] text-danger">{(send.error as Error).message}</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
