"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  SupportChatLayout,
  type SupportBubble,
  type SupportEntry,
} from "./SupportChatLayout";
import {
  toastSupportError,
  toastSupportSuccess,
  useSupportAttachment,
  useSupportTickets,
  useTicketMessages,
  type AdminTicket,
} from "./support-data";

/** ترتیب دکمه‌های فیلتر اولویت (خواستهٔ کاربر: بالا، متوسط، پایین) */
const PRIORITY_FILTERS = ["high", "medium", "low"] as const;

/** تب تیکت‌ها — همان چیدمان چت زنده، بدون نشان پیام‌رسان */
export function SupportTicketsTab() {
  const { t } = useLocale();
  const qc = useQueryClient();
  const { tickets, entries, isLoading } = useSupportTickets();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [pinnedSel, setPinnedSel] = useState<SupportEntry | null>(null);
  const [text, setText] = useState("");
  // پیوست آماده ارسال و پیام در حال ویرایش
  const {
    attachment,
    uploading,
    progress: uploadProgress,
    pick: pickFile,
    clear: clearAttachment,
  } = useSupportAttachment();
  const [editing, setEditing] = useState<SupportBubble | null>(null);
  // هیچ اولویتی به‌صورت پیش‌فرض انتخاب نیست؛ هر دکمه مستقل انتخاب/لغو می‌شود
  const [priorityFilters, setPriorityFilters] = useState<Set<string>>(new Set());

  const selected = entries.find((e) => e.key === selectedKey) ?? null;
  const sel = selected ?? (selectedKey ? pinnedSel : null);
  const ticket: AdminTicket | null =
    tickets.find((t) => t.id === sel?.id) ?? (pinnedSel ? (tickets.find((t) => t.id === pinnedSel.id) ?? null) : null);

  const thread = useTicketMessages(sel?.id ?? null);

  const priorityById = useMemo(
    () => new Map(tickets.map((t) => [t.id, t.priority])),
    [tickets]
  );
  const filteredEntries = useMemo(
    () =>
      priorityFilters.size === 0
        ? entries
        : entries.filter(
            (e) =>
              e.id != null &&
              priorityFilters.has(priorityById.get(e.id) ?? "medium")
          ),
    [entries, priorityFilters, priorityById]
  );

  const togglePriority = (priority: string) => {
    setPriorityFilters((prev) => {
      const next = new Set(prev);
      if (next.has(priority)) next.delete(priority);
      else next.add(priority);
      return next;
    });
  };

  const bubbles = useMemo<SupportBubble[]>(
    () =>
      (thread.data?.data ?? []).map((m) => ({
        key: `t-${m.id}`,
        id: m.id,
        out: m.is_staff,
        body: m.body,
        at: m.created_at,
        status: m.is_staff ? "sent" : undefined,
        edited: Boolean(m.edited_at),
        attachment: m.attachment_path
          ? {
              path: m.attachment_path,
              name: m.attachment_name,
              mime: m.attachment_mime,
              url: m.attachment_url,
            }
          : null,
      })),
    [thread.data]
  );

  const send = useMutation({
    mutationFn: async () => {
      if (!sel?.id) return;
      await queryFetch(`/backend/admin/tickets/${sel.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text.trim(), ...(attachment ? { attachment } : {}) }),
      });
    },
    // بج نخوانده به‌محض ارسال پاسخ محو شود: وضعیت تیکت در کش همان‌جا
    // «پاسخ داده شده» می‌شود (پاسخ سرور هم همین وضعیت را برمی‌گرداند)؛
    // بج تب هم از همین کش شمرده می‌شود و فوراً کم می‌شود.
    onMutate: async () => {
      const id = sel?.id;
      if (!id) return;
      await qc.cancelQueries({ queryKey: ["admin-support-tickets"] });
      const prev = qc.getQueryData<AdminTicket[]>(["admin-support-tickets"]);
      qc.setQueryData<AdminTicket[]>(["admin-support-tickets"], (old) =>
        old?.map((t) => (t.id === id ? { ...t, status: "answered" } : t))
      );
      return { prev };
    },
    onError: (e, _v, ctx) => {
      // اگر ارسال ناموفق بود، وضعیت قبلی برگردد
      if (ctx?.prev) qc.setQueryData(["admin-support-tickets"], ctx.prev);
      toastSupportError(e, "ارسال پیام ناموفق بود");
    },
    onSuccess: () => {
      setText("");
      clearAttachment();
      qc.invalidateQueries({ queryKey: ["admin-ticket-messages", sel?.id] });
      qc.invalidateQueries({ queryKey: ["admin-support-tickets"] });
      toastSupportSuccess("پیام ارسال شد.");
    },
  });

  /** ویرایش متن پیام تیکت (هم پیام کاربر و هم پاسخ پشتیبانی) */
  const saveEdit = useMutation({
    mutationFn: async () => {
      if (!editing?.id) return;
      await queryFetch(`/backend/admin/tickets/messages/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({ body: text.trim() }),
      });
    },
    onSuccess: () => {
      setText("");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-ticket-messages", sel?.id] });
      toastSupportSuccess("ویرایش پیام ذخیره شد.");
    },
    onError: (e) => toastSupportError(e, "ویرایش پیام ناموفق بود"),
  });

  const removeMessage = useMutation({
    mutationFn: async (bubble: SupportBubble) => {
      if (!bubble.id) return;
      await queryFetch(`/backend/admin/tickets/messages/${bubble.id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      if (editing) {
        setEditing(null);
        setText("");
      }
      qc.invalidateQueries({ queryKey: ["admin-ticket-messages", sel?.id] });
      toastSupportSuccess("پیام حذف شد.");
    },
    onError: (e) => toastSupportError(e, "حذف پیام ناموفق بود"),
  });

  const priorityKey =
    ticket?.priority === "high"
      ? "priority.high"
      : ticket?.priority === "low"
        ? "priority.low"
        : "priority.medium";

  return (
    <SupportChatLayout
      entries={filteredEntries}
      entriesLoading={isLoading}
      emptyListText="تیکتی وجود ندارد."
      listHeader={
        <div
          className="flex h-10 shrink-0 items-center gap-1.5 border-b border-border-subtle px-2 dark:border-white/10"
          role="group"
          aria-label={t("priority.ticketsPriorityFilter")}
        >
          {PRIORITY_FILTERS.map((priority) => {
            const active = priorityFilters.has(priority);
            return (
              <button
                key={priority}
                type="button"
                aria-pressed={active}
                onClick={() => togglePriority(priority)}
                className={`inline-flex h-7 min-w-0 cursor-pointer items-center justify-center overflow-hidden text-ellipsis whitespace-nowrap rounded-full border px-2.5 text-[11px] font-medium transition-colors lg:flex-1 lg:justify-center ${
                  active
                    ? "border-brand bg-brand text-white"
                    : "border-gray-200 bg-transparent text-gray-500 hover:border-brand/50 hover:text-brand dark:border-white/20 dark:text-gray-400 dark:hover:text-orange-200"
                }`}
              >
                <span className="lg:hidden">{t(`priority.${priority}`)}</span>
                <span className="hidden lg:inline">
                  {t(`priority.${priority}Label`)}
                </span>
              </button>
            );
          })}
        </div>
      }
      selectedKey={selectedKey}
      onSelect={(e) => {
        setSelectedKey(e.key);
        setPinnedSel(e);
        // پیوست/ویرایشِ گفتگوی قبلی به گفتگوی تازه نچسبد و آپلود در جریان هم بی‌اثر شود
        clearAttachment();
        setText("");
        setEditing(null);
      }}
      bubbles={bubbles}
      threadLoading={thread.isPending}
      threadError={thread.isError}
      emptyThreadText={t("tickets.noMessages")}
      threadHeader={
        ticket ? (
          <div className="flex h-10 shrink-0 items-center border-b border-border-subtle px-4 dark:border-white/10">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm font-bold text-ink dark:text-zinc-100">
                {ticket.subject}
              </span>
              <StatusBadge status={ticket.status} />
              <span className="text-[11px] text-ink-muted dark:text-zinc-400">
                {t(priorityKey)}
              </span>
            </div>
          </div>
        ) : null
      }
      pendingBubble={
        attachment
          ? {
              key: "pending",
              out: true,
              body: "",
              attachment,
              uploading,
              progress: uploadProgress,
              // تا وقتی پیام واقعاً ارسال نشده، تیک «ارسال‌شده» نشان داده نمی‌شود
              status: uploading ? undefined : send.isError ? "failed" : "ready",
            }
          : null
      }
      onCancelPending={() => clearAttachment()}
      composer={{
        value: text,
        onChange: setText,
        onSubmit: () => {
          if (editing) {
            if (text.trim() && !saveEdit.isPending) saveEdit.mutate();
            return;
          }
          if ((!text.trim() && !attachment) || send.isPending || uploading) return;
          send.mutate();
        },
        pending: send.isPending || saveEdit.isPending,
        placeholder: editing ? "متن پیام را ویرایش کنید…" : "پاسخ به تیکت…",
        uploading,
        hasAttachment: attachment != null,
        onPickFile: editing ? undefined : pickFile,
        editing: editing != null,
        onCancelEdit: () => {
          setEditing(null);
          setText("");
        },
      }}
      onEditBubble={(b) => {
        setEditing(b);
        setText(b.body);
        clearAttachment();
      }}
      onDeleteBubble={(b) => removeMessage.mutate(b)}
    />
  );
}
