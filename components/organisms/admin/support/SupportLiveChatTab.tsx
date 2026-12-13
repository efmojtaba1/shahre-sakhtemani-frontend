"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import {
  messagingApi,
  type ConversationsPage,
  type MessagingMessage,
} from "@/lib/api/messaging";
import { SupportChatLayout, type SupportBubble, type SupportEntry } from "./SupportChatLayout";
import { useChatEntries, type SiteConversation } from "./support-data";

interface ChatMsg {
  id: number;
  body: string;
  sender_role: "user" | "admin" | string;
  created_at?: string;
}

interface SiteThread {
  data?: ChatMsg[];
}

/** تب چت زنده — کاربران سایت و پیام‌رسان‌ها در یک فهرست */
export function SupportLiveChatTab() {
  const qc = useQueryClient();
  const { entries, isLoading } = useChatEntries();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [pinnedSel, setPinnedSel] = useState<SupportEntry | null>(null);
  const [text, setText] = useState("");

  const selected = entries.find((e) => e.key === selectedKey) ?? null;
  const sel = selected ?? (selectedKey ? pinnedSel : null);

  const siteThread = useQuery({
    queryKey: ["admin-chat", sel?.source === "site" ? sel.id : null],
    queryFn: () =>
      queryFetch<SiteThread>(
        `/backend/admin/chats/${sel && sel.source === "site" ? sel.id : 0}`
      ),
    enabled: sel?.source === "site",
    refetchInterval: 15_000,
  });

  const msgThread = useQuery({
    queryKey: ["messaging-thread", sel?.source === "messaging" ? sel.id : null],
    queryFn: () =>
      messagingApi.thread(sel && sel.source === "messaging" ? (sel.id ?? 0) : 0),
    enabled: sel?.source === "messaging",
    refetchInterval: 10_000,
  });

  const threadLoading = sel?.source === "site" ? siteThread.isPending : msgThread.isPending;
  const threadError = sel?.source === "site" ? siteThread.isError : msgThread.isError;

  const bubbles = useMemo<SupportBubble[]>(() => {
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

  // باز کردن مکالمه در سرور «خوانده» می‌شود؛ بج تب/ردیف فقط اگر واقعاً نخوانده مانده باشد رفرش شود
  useEffect(() => {
    if (!siteThread.data || sel?.source !== "site" || sel.id == null) return;
    const list = qc.getQueryData<SiteConversation[]>(["admin-chats"]);
    if (list?.some((c) => c.user_id === sel.id && c.unread > 0)) {
      qc.invalidateQueries({ queryKey: ["admin-chats"] });
    }
  }, [siteThread.data, sel, qc]);

  useEffect(() => {
    if (!msgThread.data || sel?.source !== "messaging" || sel.id == null) return;
    const list = qc.getQueryData<ConversationsPage>(["messaging-conversations"]);
    if (list?.data.some((c) => c.id === sel.id && c.unread_count > 0)) {
      qc.invalidateQueries({ queryKey: ["messaging-conversations"] });
    }
  }, [msgThread.data, sel, qc]);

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
        await messagingApi.reply(sel.id ?? 0, body);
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

  /**
   * با باز کردن یک گفتگو، بج نخواندهٔ همان کاربر فوراً محو می‌شود (مثل
   * پیام‌رسان‌ها)؛ سرور هم هنگام باز شدن گفتگو آن را صفر می‌کند و
   * invalidateهای بالا فقط برای هم‌گامی دوباره داده می‌گیرند.
   */
  const clearUnread = (e: SupportEntry) => {
    if (e.id == null) return;
    if (e.source === "site") {
      qc.setQueryData<SiteConversation[]>(["admin-chats"], (old) =>
        old?.map((c) => (c.user_id === e.id ? { ...c, unread: 0 } : c))
      );
    } else if (e.source === "messaging") {
      qc.setQueryData<ConversationsPage>(["messaging-conversations"], (old) =>
        old
          ? {
              ...old,
              data: old.data.map((c) => (c.id === e.id ? { ...c, unread_count: 0 } : c)),
            }
          : old
      );
    }
  };

  return (
    <SupportChatLayout
      entries={entries}
      entriesLoading={isLoading}
      liftAvatarInitial
      selectedKey={selectedKey}
      onSelect={(e) => {
        setSelectedKey(e.key);
        setPinnedSel(e);
        clearUnread(e);
      }}
      bubbles={bubbles}
      threadLoading={threadLoading}
      threadError={threadError}
      composer={{
        value: text,
        onChange: setText,
        onSubmit: submit,
        pending: send.isPending,
        error: send.isError ? (send.error as Error).message : null,
      }}
    />
  );
}
