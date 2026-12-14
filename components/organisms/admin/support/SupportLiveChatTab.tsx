"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import {
  messagingApi,
  type ConversationsPage,
  type MessagingMessage,
} from "@/lib/api/messaging";
import {
  SupportChatLayout,
  type SupportBubble,
  type SupportEntry,
} from "./SupportChatLayout";
import {
  toastSupportError,
  toastSupportSuccess,
  useChatEntries,
  useSupportAttachment,
  type SiteConversation,
} from "./support-data";

interface ChatMsg {
  id: number;
  body: string;
  sender_role: "user" | "admin" | string;
  created_at?: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  edited_at?: string | null;
  /** زمان خوانده شدن پیام توسط کاربر — مبنای تیک دوم */
  read_at?: string | null;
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
  // پیوست آماده ارسال و پیام در حال ویرایش
  const {
    attachment,
    uploading,
    progress: uploadProgress,
    pick: pickFile,
    clear: clearAttachment,
  } = useSupportAttachment();
  const [editing, setEditing] = useState<SupportBubble | null>(null);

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
        id: m.id,
        out: m.sender_role === "admin",
        body: m.body,
        at: m.created_at,
        // پاسخ ادمین: یک تیک بعد از ارسال، دو تیک بعد از خواندن توسط کاربر
        status: m.sender_role === "admin" ? (m.read_at ? "read" : "sent") : undefined,
        edited: Boolean(m.edited_at),
        attachment: m.attachment_path
          ? { path: m.attachment_path, name: m.attachment_name, mime: m.attachment_mime }
          : null,
      }));
    }
    const msgs: MessagingMessage[] = msgThread.data?.data.messages ?? [];
    return msgs.map((m) => {
      const all = (m.attachments ?? []) as Record<string, unknown>[];
      const first = all[0];
      return {
        key: `m-${m.id}`,
        id: m.id,
        out: m.direction === "outgoing",
        body: m.body ?? (m.attachments?.length ? "" : `[${m.type}]`),
        at: m.created_at,
        status: m.status === "sent" ? "sent" : m.status,
        error: m.error,
        attachment: first
          ? {
              path: (first.path as string) ?? null,
              url: (first.url as string) ?? null,
              name: (first.name as string) ?? null,
              mime: (first.mime as string) ?? null,
              type: (first.type as string) ?? null,
            }
          : null,
        // بقیه پیوست‌ها هم نمایش داده شوند، نه فقط اولی
        attachments: all.slice(1).map((a) => ({
          path: (a.path as string) ?? null,
          url: (a.url as string) ?? null,
          name: (a.name as string) ?? null,
          mime: (a.mime as string) ?? null,
          type: (a.type as string) ?? null,
        })),
      };
    });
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

  const refreshThreads = () => {
    qc.invalidateQueries({ queryKey: ["admin-chat"] });
    qc.invalidateQueries({ queryKey: ["messaging-thread"] });
    qc.invalidateQueries({ queryKey: ["admin-chats"] });
    qc.invalidateQueries({ queryKey: ["messaging-conversations"] });
  };

  const send = useMutation({
    mutationFn: async () => {
      if (!sel) return;
      const body = text.trim();
      if (sel.source === "site") {
        await queryFetch(`/backend/admin/chats/${sel.id}`, {
          method: "POST",
          body: JSON.stringify({ body, ...(attachment ? { attachment } : {}) }),
        });
      } else {
        await messagingApi.reply(
          sel.id ?? 0,
          body,
          attachment?.path
            ? { path: attachment.path, name: attachment.name, mime: attachment.mime }
            : null
        );
      }
    },
    onSuccess: () => {
      setText("");
      clearAttachment();
      refreshThreads();
      toastSupportSuccess("پیام ارسال شد.");
    },
    onError: (e) => toastSupportError(e, "ارسال پیام ناموفق بود"),
  });

  /** ذخیره ویرایش متن پیام (هم پیام کاربر و هم پاسخ ادمین) */
  const saveEdit = useMutation({
    mutationFn: async () => {
      if (!editing?.id) return;
      const body = text.trim();
      if (editing.key.startsWith("m-")) await messagingApi.updateMessage(editing.id, body);
      else
        await queryFetch(`/backend/admin/chats/messages/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify({ body }),
        });
    },
    onSuccess: () => {
      setText("");
      setEditing(null);
      refreshThreads();
      toastSupportSuccess("ویرایش پیام ذخیره شد.");
    },
    onError: (e) => toastSupportError(e, "ویرایش پیام ناموفق بود"),
  });

  const removeMessage = useMutation({
    mutationFn: async (bubble: SupportBubble) => {
      if (!bubble.id) return;
      if (bubble.key.startsWith("m-")) await messagingApi.deleteMessage(bubble.id);
      else
        await queryFetch(`/backend/admin/chats/messages/${bubble.id}`, {
          method: "DELETE",
        });
    },
    onSuccess: () => {
      if (editing) {
        setEditing(null);
        setText("");
      }
      refreshThreads();
      toastSupportSuccess("پیام حذف شد.");
    },
    onError: (e) => toastSupportError(e, "حذف پیام ناموفق بود"),
  });

  const submit = () => {
    if (!sel || send.isPending || uploading) return;
    if (!text.trim() && !attachment) return;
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
        // پیوست/ویرایشِ گفتگوی قبلی به گفتگوی تازه نچسبد و آپلود در جریان هم بی‌اثر شود
        clearAttachment();
        setText("");
        setEditing(null);
      }}
      bubbles={bubbles}
      threadLoading={threadLoading}
      threadError={threadError}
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
        onSubmit: () => (editing ? saveEdit.mutate() : submit()),
        pending: send.isPending || saveEdit.isPending,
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
