"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import { SupportChatLayout, type SupportBubble, type SupportEntry } from "./SupportChatLayout";
import {
  useContactMessage,
  useSupportContactMessages,
  type ContactMsg,
} from "./support-data";

const timeOf = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("fa-IR") : "");

/** تب پیام‌های تماس — همان چیدمان چت زنده، بدون نشان پیام‌رسان */
export function SupportContactTab() {
  const qc = useQueryClient();
  const { entries, isLoading } = useSupportContactMessages();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [pinnedSel, setPinnedSel] = useState<SupportEntry | null>(null);
  const [reply, setReply] = useState("");

  const selected = entries.find((e) => e.key === selectedKey) ?? null;
  const sel = selected ?? (selectedKey ? pinnedSel : null);
  const detail = useContactMessage(sel?.id ?? null);

  // show در بک‌اند پیام «در انتظار» را خوانده می‌کند؛ بج تب باید فوراً کم شود
  useEffect(() => {
    if (!detail.data) return;
    const d = detail.data;
    qc.setQueryData<ContactMsg[]>(["admin-contact-messages"], (old) =>
      old?.map((m) => (m.id === d.id ? { ...m, status: d.status } : m))
    );
  }, [detail.data, qc]);

  const bubbles = useMemo<SupportBubble[]>(() => {
    const d = detail.data;
    if (!d) return [];
    const list: SupportBubble[] = [
      { key: `c-${d.id}`, out: false, body: d.message, at: d.created_at },
    ];
    if (d.reply_message) {
      list.push({
        key: `c-${d.id}-reply`,
        out: true,
        body: d.reply_message,
        at: d.replied_at,
        status: "sent",
      });
    }
    return list;
  }, [detail.data]);

  const send = useMutation({
    mutationFn: async () => {
      if (!sel?.id) return;
      await queryFetch(`/backend/admin/contact-messages/${sel.id}/reply`, {
        method: "POST",
        body: JSON.stringify({ reply_message: reply.trim() }),
      });
    },
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["admin-contact-message", sel?.id] });
      qc.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    },
  });

  return (
    <SupportChatLayout
      entries={entries}
      entriesLoading={isLoading}
      emptyListText="پیامی وجود ندارد."
      selectedKey={selectedKey}
      onSelect={(e) => {
        setSelectedKey(e.key);
        setPinnedSel(e);
      }}
      bubbles={bubbles}
      threadLoading={detail.isPending}
      threadError={detail.isError}
      emptyThreadText="این پیام متنی ندارد."
      threadHeader={
        detail.data ? (
          <div className="border-b border-border-subtle px-4 py-2.5 dark:border-white/10">
            <p className="truncate text-sm font-bold text-ink dark:text-zinc-100">
              {detail.data.subject}
            </p>
            <p className="mt-1 text-[11px] text-ink-muted dark:text-zinc-400">
              {detail.data.name} · <span dir="ltr">{detail.data.email}</span>
              {detail.data.phone ? ` · ${detail.data.phone}` : ""} ·{" "}
              {timeOf(detail.data.created_at)}
            </p>
          </div>
        ) : null
      }
      composer={{
        value: reply,
        onChange: setReply,
        onSubmit: () => {
          if (!reply.trim() || send.isPending) return;
          send.mutate();
        },
        pending: send.isPending,
        error: send.isError ? (send.error as Error).message : null,
        placeholder: "پاسخ به این پیام…",
      }}
    />
  );
}
