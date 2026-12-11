"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  messagingApi,
  type MessagingConversation,
  type MessagingMessage,
} from "@/lib/api/messaging";
import { useRtlTextField } from "@/hooks/use-rtl-text-field";
import { AdminMessagingChannelsPanel } from "./AdminMessagingChannelsPanel";

/** رنگ و نام هر پلتفرم پیام‌رسان */
const PLATFORM_META: Record<string, { label: string; color: string; bg: string }> = {
  telegram: { label: "تلگرام", color: "#229ED9", bg: "#E8F6FD" },
  bale: { label: "بله", color: "#0F9D58", bg: "#E7F6EE" },
  rubika: { label: "روبیکا", color: "#7C3AED", bg: "#F1EAFF" },
  whatsapp: { label: "واتساپ", color: "#128C7E", bg: "#E6F5F1" },
  instagram: { label: "اینستاگرام", color: "#C13584", bg: "#FBEAF4" },
  eitaa: { label: "ایتا", color: "#EF6C1F", bg: "#FDEFE6" },
  soroush: { label: "سروش پلاس", color: "#E4002B", bg: "#FDE8EB" },
};

const platformOf = (p?: string | null) =>
  PLATFORM_META[p ?? ""] ?? { label: p ?? "?", color: "#4B5563", bg: "#F3F4F6" };

const AVATAR_COLORS = ["#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1"];

function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] ?? "") + (parts[1][0] ?? "");
}

function contactName(c?: MessagingConversation | null): string {
  const n = c?.contact?.name?.trim();
  if (n) return n;
  if (c?.contact?.username) return `@${c.contact.username}`;
  return c ? `چت #${c.platform_chat_id}` : "";
}

function timeOf(iso?: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const same = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (same(d, today)) return "امروز";
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (same(d, y)) return "دیروز";
  return d.toLocaleDateString("fa-IR", { day: "numeric", month: "long", year: "numeric" });
}

function Avatar({ name, platform, size = 40 }: { name: string; platform?: string | null; size?: number }) {
  return (
    <span className="relative inline-flex shrink-0">
      <span
        className="badge-center rounded-full font-bold text-white"
        style={{ width: size, height: size, backgroundColor: avatarColor(name || "?"), fontSize: size * 0.36 }}
      >
        {initials(name)}
      </span>
      {platform && (
        <span
          className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-zinc-900"
          style={{ backgroundColor: platformOf(platform).color }}
        />
      )}
    </span>
  );
}

/** حباب پیام — شبیه واتساپ/تلگرام */
function Bubble({ message }: { message: MessagingMessage }) {
  const out = message.direction === "outgoing";
  const failed = message.status === "failed";
  return (
    <div className={`flex ${out ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-6 shadow-sm sm:max-w-[70%] ${
          out
            ? `rounded-tl-sm ${failed ? "bg-red-50 text-red-700" : "bg-brand text-white"}`
            : "rounded-tr-sm bg-white dark:bg-zinc-900 text-ink-secondary"
        }`}
      >
        <p className="whitespace-pre-line break-words">{message.body ?? `[${message.type}]`}</p>
        <span
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
            out && !failed ? "text-white/70" : "text-ink-faint"
          }`}
        >
          <span className="num">{timeOf(message.created_at)}</span>
          {out && (
            <span title={message.error ?? undefined}>
              {message.status === "sent" ? "✓✓" : message.status === "failed" ? "⚠" : "🕓"}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

type DayItem = { key: string; label?: string; message?: MessagingMessage };

function InboxView() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [status, setStatus] = useState<"" | "open" | "closed">("");
  const [channelId, setChannelId] = useState<number | "">("");
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const channelsQuery = useQuery({
    queryKey: ["messaging-channels"],
    queryFn: messagingApi.channels,
    staleTime: 60_000,
  });

  const conversationsQuery = useQuery({
    queryKey: ["messaging-conversations", status, channelId],
    queryFn: () =>
      messagingApi.conversations({
        status: status || undefined,
        channel_id: channelId || undefined,
      }),
    refetchInterval: 15_000,
  });

  const threadQuery = useQuery({
    queryKey: ["messaging-thread", selectedId],
    queryFn: () => messagingApi.thread(selectedId as number),
    enabled: selectedId != null,
    refetchInterval: 10_000,
  });

  const reply = useMutation({
    mutationFn: (body: string) => messagingApi.reply(selectedId as number, body),
    onSuccess: () => {
      setText("");
      qc.invalidateQueries({ queryKey: ["messaging-thread", selectedId] });
      qc.invalidateQueries({ queryKey: ["messaging-conversations"] });
    },
  });

  const toggleStatus = useMutation({
    mutationFn: (c: MessagingConversation) =>
      messagingApi.updateConversation(c.id, { status: c.status === "open" ? "closed" : "open" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["messaging-thread", selectedId] });
      qc.invalidateQueries({ queryKey: ["messaging-conversations"] });
    },
  });

  const channels = channelsQuery.data?.data ?? [];
  const conversations = conversationsQuery.data?.data ?? [];
  const conversation =
    threadQuery.data?.data.conversation ?? conversations.find((c) => c.id === selectedId) ?? null;
  const messages = useMemo(() => threadQuery.data?.data.messages ?? [], [threadQuery.data]);
  const lastMessageId = messages.length ? messages[messages.length - 1].id : 0;

  // اسکرول خودکار به آخرین پیام (مثل واتساپ)
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastMessageId, selectedId]);

  const days = useMemo<DayItem[]>(() => {
    const items: DayItem[] = [];
    let last = "";
    for (const m of messages) {
      const label = dayLabel(m.created_at);
      if (label !== last) {
        items.push({ key: `day-${m.id}`, label });
        last = label;
      }
      items.push({ key: `msg-${m.id}`, message: m });
    }
    return items;
  }, [messages]);

  const {
    ref: textareaRef,
    dir: textareaDir,
    rtlClass,
    rtlListenerProps,
    wrapOnChange,
    wrapOnFocus,
  } = useRtlTextField<HTMLTextAreaElement>("rtl", "rtl", text);

  const send = () => {
    const body = text.trim();
    if (!body || selectedId == null || reply.isPending) return;
    reply.mutate(body);
  };

  const name = contactName(conversation);

  return (
    <div
      className="flex h-[74dvh] min-h-0 flex-1 overflow-hidden rounded-2xl border border-border-subtle bg-white lg:h-auto dark:border-white/10 dark:bg-zinc-900"
    >
      {/* ── ستون فهرست مکالمه‌ها ── */}
      <div
        className={`w-full min-w-0 flex-col border-e border-border-subtle dark:border-white/10 lg:flex lg:w-80 ${
          selectedId != null ? "hidden" : "flex"
        }`}
      >
        <div className="flex items-center gap-2 border-b border-border-subtle dark:border-white/10 p-3">
          <select
            value={channelId}
            onChange={(e) => setChannelId(e.target.value ? Number(e.target.value) : "")}
            className="h-8 min-w-0 flex-1 rounded-lg bg-field px-2 text-[11px] text-ink outline-none"
          >
            <option value="">همه کانال‌ها</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "" | "open" | "closed")}
            className="h-8 shrink-0 rounded-lg bg-field px-2 text-[11px] text-ink outline-none"
          >
            <option value="">همه</option>
            <option value="open">باز</option>
            <option value="closed">بسته</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {conversationsQuery.isLoading ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-lavender/50" />
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-ink-muted">
              <span className="text-3xl">📭</span>
              <p className="text-xs">هنوز پیامی از پیام‌رسان‌ها نرسیده است.</p>
            </div>
          ) : (
            conversations.map((c) => {
              const p = platformOf(c.channel?.platform);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`mb-1 flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-right transition-colors ${
                    selectedId === c.id ? "bg-field" : "hover:bg-surface-muted"
                  }`}
                >
                  <Avatar name={contactName(c)} platform={c.channel?.platform} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-xs font-bold text-ink">{contactName(c)}</span>
                      <span className="num shrink-0 text-[10px] text-ink-faint">{timeOf(c.last_message_at)}</span>
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[11px] text-ink-muted">{c.last_message?.body ?? "—"}</span>
                      {c.unread_count > 0 && (
                        <span className="badge-center min-w-4 rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                          {c.unread_count}
                        </span>
                      )}
                    </span>
                    <span
                      className="mt-1 inline-block rounded px-1 text-[9px]"
                      style={{ color: p.color, backgroundColor: p.bg }}
                    >
                      {p.label}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* ── پنجره چت ── */}
      <div className={`min-w-0 flex-1 flex-col ${selectedId == null ? "hidden lg:flex" : "flex"}`}>
        {selectedId == null ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-ink-muted">
            <span className="text-4xl">💬</span>
            <p className="text-xs">یک مکالمه را از فهرست انتخاب کنید</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border-subtle dark:border-white/10 px-3 py-2.5">
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-lg p-1 text-ink-muted lg:hidden"
                aria-label="بازگشت به فهرست"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <Avatar name={name} platform={conversation?.channel?.platform} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{name}</p>
                <p className="truncate text-[10px] text-ink-muted">
                  {conversation?.channel?.name}
                  {" · "}
                  {platformOf(conversation?.channel?.platform).label}
                  {conversation?.contact?.username ? ` · @${conversation.contact.username}` : ""}
                </p>
              </div>
              {conversation && (
                <button
                  type="button"
                  onClick={() => toggleStatus.mutate(conversation)}
                  className="rounded-lg bg-field px-2.5 py-1 text-[10px] text-ink-muted hover:text-ink"
                >
                  {conversation.status === "open" ? "بستن مکالمه" : "باز کردن"}
                </button>
              )}
            </div>

            {/* پیام‌ها */}
            <div
              ref={listRef}
              className="messaging-thread flex-1 space-y-1.5 overflow-y-auto p-4"
            >
              {threadQuery.isLoading ? (
                <p className="py-8 text-center text-xs text-ink-muted">در حال بارگذاری…</p>
              ) : days.length === 0 ? (
                <p className="py-8 text-center text-xs text-ink-muted">این مکالمه پیامی ندارد.</p>
              ) : (
                days.map((item) =>
                  item.label ? (
                    <div key={item.key} className="flex justify-center py-2">
                      <span className="rounded-full bg-white/90 dark:bg-zinc-800/90 px-3 py-1 text-[10px] text-ink-muted shadow-sm">
                        {item.label}
                      </span>
                    </div>
                  ) : item.message ? (
                    <Bubble key={item.key} message={item.message} />
                  ) : null,
                )
              )}
            </div>

            {/* ارسال پاسخ */}
            <div className="border-t border-border-subtle dark:border-white/10 p-2.5">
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
                      send();
                    }
                  }}
                  className={`max-h-28 min-h-10 flex-1 resize-none rounded-xl bg-field px-3 py-2.5 text-sm text-ink outline-none ${rtlClass}`}
                  {...rtlListenerProps}
                />
                <button
                  type="button"
                  onClick={send}
                  disabled={!text.trim() || reply.isPending}
                  aria-label="ارسال"
                  className="badge-center h-10 w-10 shrink-0 rounded-full bg-brand text-white hover:bg-brand-dark disabled:opacity-50"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
                    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                </button>
              </div>
              {reply.isError && (
                <p className="mt-1.5 px-1 text-[11px] text-danger">{(reply.error as Error).message}</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

type Tab = "inbox" | "channels";

/** ادمین — صندوق ورودی یکپارچه پیام‌رسان‌ها (/admin/inbox) */
export function AdminMessagingInboxPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // تب از URL مشتق می‌شود: /admin/inbox?tab=channels (دکمه چرخ‌دنده چت زنده)
  const tab: Tab = searchParams.get("tab") === "channels" ? "channels" : "inbox";
  const setTab = (next: Tab) =>
    router.replace(next === "channels" ? "/admin/inbox?tab=channels" : "/admin/inbox", {
      scroll: false,
    });

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] dark:border-white/10 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {tab === "channels" ? "تنظیمات اتصال پیام‌رسان‌ها" : "پیام‌رسان‌ها"}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/chats" className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </Link>
          {tab === "inbox" && (
            <button
              type="button"
              onClick={() => setTab("channels")}
              aria-label="تنظیمات اتصال پیام‌رسان‌ها"
              title="تنظیمات اتصال پیام‌رسان‌ها"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-field text-ink-muted hover:text-ink dark:bg-white/10 dark:text-zinc-300 dark:hover:text-white"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {tab === "inbox" ? (
        <InboxView />
      ) : (
        <div className="min-h-0 flex-1 lg:overflow-y-auto lg:pe-1">
          <AdminMessagingChannelsPanel />
        </div>
      )}
    </div>
  );
}
