"use client";

import { useState } from "react";
import Link from "next/link";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { AdminMessagingChannelsPanel } from "./AdminMessagingChannelsPanel";

/** ادمین — تنظیمات اتصال پیام‌رسان‌ها (/admin/inbox) */
export function AdminMessagingInboxPanel() {
  const [showForm, setShowForm] = useState(false);
  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] dark:border-white/10 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">تنظیمات اتصال</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {showForm ? "بستن" : "افزودن کانال"}
          </button>
          <Link href="/admin/chats" className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </Link>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        <AdminMessagingChannelsPanel showForm={showForm} setShowForm={setShowForm} />
      </div>
    </div>
  );
}
