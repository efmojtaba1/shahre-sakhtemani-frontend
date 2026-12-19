"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/atoms/Icon";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/providers/LocaleProvider";
import { toPersianDigits } from "@/lib/i18n/format";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS } from "@/lib/admin-panel-layout";
import { PRODUCT_TAB_ACTIVE_CLASS } from "@/components/organisms/admin/product-form/form-classes";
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
  { id: "tickets", label: "تیکت‌های پشتیبانی" },
  { id: "contact", label: "پیام‌های بخش تماس با ما" },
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
    <div className={`flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 ${ADMIN_MOBILE_FIXED_VIEW_CLASS} lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] dark:border-white/10 dark:bg-zinc-900`}>
      <div className="flex items-center gap-2">
        <div role="tablist" aria-label="بخش پشتیبانی" className="flex min-w-0 flex-1 items-stretch gap-2.5">
          {TABS.map((t, idx) => {
            const active = tab === t.id;
            const count = counts[t.id];
            return (
              <Fragment key={t.id}>
                {idx > 0 && (
                  <span
                    className="h-4 w-px shrink-0 self-center bg-gray-200 dark:bg-white/10"
                    aria-hidden
                  />
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  title={t.label}
                  onClick={() => selectTab(t.id)}
                  className={`relative flex h-7 min-w-0 flex-1 items-center justify-center rounded-xl px-2 text-center text-xs font-dana-medium transition-colors lg:h-8 lg:text-sm ${
                    active
                      ? PRODUCT_TAB_ACTIVE_CLASS
                      : "border border-gray-200 bg-transparent text-gray-500 hover:border-orange-300/50 hover:text-orange-300 dark:border-white/20 dark:text-gray-400 dark:hover:text-orange-200"
                  }`}
                >
                  <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{t.label}</span>
                  {count > 0 && (
                    <span
                      className={`badge-center absolute -top-1.5 -end-1.5 min-w-4 rounded-full px-1 text-[10px] font-bold leading-4 ring-2 ${
                        active
                          ? "bg-white text-orange-500 ring-orange-300 dark:bg-zinc-100 dark:text-orange-600 dark:ring-orange-300/50"
                          : "bg-brand text-white ring-white dark:ring-zinc-900"
                      }`}
                    >
                      {locale === "fa" ? toPersianDigits(String(count)) : count}
                    </span>
                  )}
                </button>
              </Fragment>
            );
          })}
        </div>

        <Link
          href="/admin/inbox"
          aria-label="تنظیمات اتصال پیام‌رسان‌ها"
          title="تنظیمات اتصال پیام‌رسان‌ها"
          className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-orange-500 dark:hover:bg-white/10 dark:hover:text-orange-300"
        >
          <Icon name="cog-6-tooth" className="h-5 w-5" />
        </Link>
      </div>

      <div className="flex min-h-[50vh] flex-1 flex-col overflow-hidden rounded-2xl border border-border-subtle lg:min-h-0 dark:border-white/10">
        {tab === "chat" && <SupportLiveChatTab />}
        {tab === "tickets" && <SupportTicketsTab />}
        {tab === "contact" && <SupportContactTab />}
      </div>
    </div>
  );
}
