"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toPersianDigits } from "@/lib/i18n/format";
import { SupportLiveChatTab } from "./SupportLiveChatTab";
import { SupportTicketsTab } from "./SupportTicketsTab";
import { SupportContactTab } from "./SupportContactTab";
import {
  useChatEntries,
  useSupportContactMessages,
  useSupportTickets,
} from "./support-data";

export type SupportTab = "chat" | "tickets" | "contact";

const TABS: { id: SupportTab; label: string }[] = [
  { id: "chat", label: "چت زنده" },
  { id: "tickets", label: "تیکت‌ها" },
  { id: "contact", label: "پیام‌های تماس" },
];

const isSupportTab = (value?: string): value is SupportTab =>
  value === "chat" || value === "tickets" || value === "contact";

/**
 * ادمین — پشتیبانی (/admin/support)
 * یک صفحه با سه تب: چت زنده، تیکت‌ها، پیام‌های تماس؛ بج هر تب تعداد نخوانده‌ها را دارد.
 */
export function AdminSupportPanel({ initialTab = "chat" }: { initialTab?: string }) {
  const router = useRouter();
  const { locale } = useLocale();
  const [tab, setTab] = useState<SupportTab>(isSupportTab(initialTab) ? initialTab : "chat");

  const chat = useChatEntries();
  const tickets = useSupportTickets();
  const contact = useSupportContactMessages();

  const counts: Record<SupportTab, number> = {
    chat: chat.unread,
    tickets: tickets.unread,
    contact: contact.unread,
  };

  const selectTab = (next: SupportTab) => {
    setTab(next);
    router.replace(`/admin/support?tab=${next}`, { scroll: false });
  };

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] dark:border-white/10 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="بخش پشتیبانی" className="flex flex-wrap items-center gap-1.5">
          {TABS.map((t) => {
            const active = tab === t.id;
            const count = counts[t.id];
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectTab(t.id)}
                className={`relative rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-brand/10 text-brand dark:bg-white/10 dark:text-white"
                    : "text-ink-muted hover:bg-surface-muted hover:text-ink dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                {t.label}
                {count > 0 && (
                  <span className="badge-center absolute -top-1.5 -end-1.5 min-w-4 rounded-full bg-brand px-1 text-[10px] font-bold leading-4 text-white ring-2 ring-white dark:ring-zinc-900">
                    {locale === "fa" ? toPersianDigits(String(count)) : count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {tab === "chat" && (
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
        )}
      </div>

      <div className="flex min-h-[50vh] flex-1 flex-col overflow-hidden rounded-2xl border border-border-subtle lg:min-h-0 dark:border-white/10">
        {tab === "chat" && <SupportLiveChatTab />}
        {tab === "tickets" && <SupportTicketsTab />}
        {tab === "contact" && <SupportContactTab />}
      </div>
    </div>
  );
}
