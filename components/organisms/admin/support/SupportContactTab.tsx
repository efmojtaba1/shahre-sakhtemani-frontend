"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";
import {
  SupportChatLayout,
  type SupportAttachmentMeta,
  type SupportBubble,
  type SupportEntry,
} from "./SupportChatLayout";
import {
  uploadSupportFile,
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
  // پیوست آماده ارسال و پیام در حال ویرایش (پیام کاربر یا پاسخ ادمین)
  const [attachment, setAttachment] = useState<SupportAttachmentMeta | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ bubble: SupportBubble; target: "reply" | "message" } | null>(
    null
  );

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
      { key: `c-${d.id}`, id: d.id, out: false, body: d.message, at: d.created_at },
    ];
    if (d.reply_message || d.reply_attachment_path) {
      list.push({
        key: `c-${d.id}-reply`,
        id: d.id,
        out: true,
        body: d.reply_message ?? "",
        at: d.replied_at,
        status: "sent",
        edited: Boolean(d.reply_edited_at),
        attachment: d.reply_attachment_path
          ? {
              path: d.reply_attachment_path,
              name: d.reply_attachment_name,
              mime: d.reply_attachment_mime,
            }
          : null,
      });
    }
    return list;
  }, [detail.data]);

  const send = useMutation({
    mutationFn: async () => {
      if (!sel?.id) return;
      await queryFetch(`/backend/admin/contact-messages/${sel.id}/reply`, {
        method: "POST",
        body: JSON.stringify({
          reply_message: reply.trim(),
          ...(attachment ? { reply_attachment: attachment } : {}),
        }),
      });
    },
    onSuccess: () => {
      setReply("");
      setAttachment(null);
      qc.invalidateQueries({ queryKey: ["admin-contact-message", sel?.id] });
      qc.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    },
  });

  /** ویرایش متن پیام کاربر یا پاسخ ادمین */
  const saveEdit = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      const { bubble, target } = editing;
      if (target === "reply") {
        await queryFetch(`/backend/admin/contact-messages/${bubble.id}/reply`, {
          method: "PATCH",
          body: JSON.stringify({ reply_message: reply.trim() }),
        });
      } else {
        await queryFetch(`/backend/admin/contact-messages/${bubble.id}`, {
          method: "PATCH",
          body: JSON.stringify({ message: reply.trim() }),
        });
      }
    },
    onSuccess: () => {
      setReply("");
      setEditing(null);
      qc.invalidateQueries({ queryKey: ["admin-contact-message", sel?.id] });
      qc.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    },
  });

  const removeMessage = useMutation({
    mutationFn: async (bubble: SupportBubble) => {
      if (!bubble.id) return;
      const isReply = bubble.key.endsWith("-reply");
      await queryFetch(
        `/backend/admin/contact-messages/${bubble.id}${isReply ? "/reply" : ""}`,
        { method: "DELETE" }
      );
    },
    onSuccess: () => {
      if (editing) {
        setEditing(null);
        setReply("");
      }
      qc.invalidateQueries({ queryKey: ["admin-contact-message", sel?.id] });
      qc.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    },
  });

  const pickFile = async (file: File) => {
    setUploading(true);
    try {
      await uploadSupportFile(file, setAttachment, setUploadProgress);
    } catch (err) {
      window.alert((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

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
      pendingBubble={
        attachment
          ? {
              key: "pending",
              out: true,
              body: "",
              attachment,
              uploading,
              progress: uploadProgress,
              status: uploading ? undefined : "sent",
            }
          : null
      }
      onCancelPending={() => setAttachment(null)}
      composer={{
        value: reply,
        onChange: setReply,
        onSubmit: () => {
          if (editing) {
            if (reply.trim() && !saveEdit.isPending) saveEdit.mutate();
            return;
          }
          if ((!reply.trim() && !attachment) || send.isPending || uploading) return;
          send.mutate();
        },
        pending: send.isPending || saveEdit.isPending,
        error: (send.error ?? saveEdit.error ?? removeMessage.error)
          ? ((send.error ?? saveEdit.error ?? removeMessage.error) as Error).message
          : null,
        placeholder: editing
          ? editing.target === "reply"
            ? "متن پاسخ را ویرایش کنید…"
            : "متن پیام کاربر را ویرایش کنید…"
          : "پاسخ به این پیام…",
        uploading,
        hasAttachment: attachment != null,
        onPickFile: editing ? undefined : pickFile,
        editing: editing != null,
        onCancelEdit: () => {
          setEditing(null);
          setReply("");
        },
      }}
      onEditBubble={(b) => {
        setEditing({ bubble: b, target: b.key.endsWith("-reply") ? "reply" : "message" });
        setReply(b.body);
        setAttachment(null);
      }}
      onDeleteBubble={(b) => removeMessage.mutate(b)}
    />
  );
}
