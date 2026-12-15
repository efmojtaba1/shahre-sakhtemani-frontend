"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatErrorMessage } from "@/lib/format-error-message";
import { appToast } from "@/lib/toast";
import { backendUrlFor, queryFetch } from "@/lib/query/fetcher";
import { messagingApi } from "@/lib/api/messaging";
import type { SupportAttachmentMeta, SupportEntry } from "./SupportChatLayout";

/**
 * آپلود پیوست پیام پشتیبانی (عکس، ویدیو یا فایل) و برگرداندن مسیر ذخیره‌شده.
 * همان endpoint برای هر سه تب مشترک است.
 */
export function uploadSupportAttachment(
  file: File,
  onProgress?: (percent: number) => void
): Promise<SupportAttachmentMeta> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    const xhr = new XMLHttpRequest();
    // توکن در کوکی httpOnly است؛ با withCredentials مرورگر خودش می‌فرستد
    xhr.open("POST", backendUrlFor("/backend/admin/support/attachments"));
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let payload: { data?: SupportAttachmentMeta; message?: string } = {};
      try {
        payload = JSON.parse(xhr.responseText || "{}");
      } catch {
        // پاسخ غیر JSON (مثلاً صفحه خطای سرور)
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload.data) resolve(payload.data);
      else reject(new Error(formatErrorMessage(payload.message ?? "خطا در آپلود پیوست")));
    };
    xhr.onerror = () => reject(new Error("خطا در ارتباط با سرور"));
    xhr.ontimeout = () => reject(new Error("زمان آپلود پیوست تمام شد"));
    xhr.send(form);
  });
}

/**
 * آپلود پیوست با پیش‌نمایش فوری فایل محلی و درصد پیشرفت.
 * پیش‌نمایش تا پایان آپلود با object URL نمایش داده می‌شود و بعد با
 * متادیتای سرور جایگزین می‌شود.
 */
export async function uploadSupportFile(
  file: File,
  setAttachment: (attachment: SupportAttachmentMeta | null) => void,
  setProgress: (percent: number | null) => void
): Promise<void> {
  const localUrl = URL.createObjectURL(file);
  setAttachment({ path: null, url: localUrl, name: file.name, mime: file.type });
  setProgress(0);
  try {
    const uploaded = await uploadSupportAttachment(file, setProgress);
    // سرور قدیمی ممکن است mime/name برنگرداند؛ از خود فایل استفاده می‌شود تا پیش‌نمایش رسانه از دست نرود
    setAttachment({
      ...uploaded,
      name: uploaded.name || file.name,
      mime: uploaded.mime || file.type || "application/octet-stream",
    });
  } catch (err) {
    setAttachment(null);
    throw err;
  } finally {
    URL.revokeObjectURL(localUrl);
    setProgress(null);
  }
}

/** خطای عملیات پشتیبانی را به‌صورت toast نشان می‌دهد (نه متن زیر فرم) */
export function toastSupportError(error: unknown, fallback = "عملیات ناموفق بود") {
  appToast.error(error instanceof Error && error.message ? error.message : fallback);
}

/** پیام موفقیت عملیات پشتیبانی */
export function toastSupportSuccess(message: string) {
  appToast.success(message);
}

/**
 * چرخه عمر «پیوست آماده ارسال» در فرم پاسخ پشتیبانی:
 * - انتخاب فایل جدید وقتی پیوست قبلی هنوز ارسال نشده، بی‌صدا آن را دور نمی‌ریزد
 *   (تأیید می‌گیرد) و اگر آپلود جدید شکست بخورد، پیوست قبلی برمی‌گردد.
 * - با عوض شدن گفتگو (clear) نتیجه آپلودِ در جریان دیگر روی گفتگوی تازه نمی‌نشیند.
 */
export function useSupportAttachment() {
  const [attachment, setAttachment] = useState<SupportAttachmentMeta | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  // شناسه نسل آپلود: هر بار clear یا آپلود تازه زیاد می‌شود و نتیجه‌های کهنه نادیده می‌مانند
  const generation = useRef(0);

  const clear = useCallback(() => {
    generation.current += 1;
    setAttachment(null);
    setProgress(null);
    setUploading(false);
  }, []);

  const pick = useCallback(
    async (file: File) => {
      if (attachment && !window.confirm("یک پیوست هنوز ارسال نشده است؛ جایگزین شود؟")) {
        return;
      }
      const previous = attachment;
      const mine = ++generation.current;
      const current = () => mine === generation.current;
      setUploading(true);
      try {
        await uploadSupportFile(
          file,
          (next) => {
            if (current()) setAttachment(next);
          },
          (percent) => {
            if (current()) setProgress(percent);
          }
        );
      } catch (err) {
        if (current()) {
          // پیوست قبلی از دست نرود؛ فقط آپلود ناموفق جدید دور ریخته می‌شود
          setAttachment(previous);
          toastSupportError(err, "آپلود پیوست انجام نشد");
        }
      } finally {
        if (current()) setUploading(false);
      }
    },
    [attachment]
  );

  return { attachment, uploading, progress, pick, clear };
}

export interface ChatUser {
  id: number;
  name?: string;
  display_name?: string;
  first_name?: string;
  last_name?: string;
  mobile?: string;
}

export interface SiteConversation {
  user_id: number;
  user?: ChatUser | null;
  unread: number;
  last_message?: string | null;
  last_at?: string | null;
}

export interface AdminTicket {
  id: number;
  subject: string;
  status: string;
  priority: string;
  user_id?: number;
  user_name?: string;
  user?: {
    id?: number;
    first_name?: string;
    last_name?: string;
    display_name?: string;
  } | null;
  created_at?: string;
  updated_at?: string;
}

export interface ContactMsg {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  reply_message?: string | null;
  reply_attachment_path?: string | null;
  reply_attachment_name?: string | null;
  reply_attachment_mime?: string | null;
  reply_attachment_url?: string | null;
  reply_edited_at?: string | null;
  replied_at?: string | null;
  status: number;
  created_at?: string;
}

export interface TicketMessage {
  id: number;
  body: string;
  is_staff: boolean;
  created_at?: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  attachment_url?: string | null;
  edited_at?: string | null;
}

interface Paginated<T> {
  data: T[];
  current_page?: number;
  last_page?: number;
}

/** همهٔ صفحات یک لیست صفحه‌بندی‌شده (سقف ۲۰ صفحه) — بج‌های نخوانده باید دقیق باشند */
async function fetchAllPages<T>(path: string): Promise<T[]> {
  const first = await queryFetch<Paginated<T>>(path);
  const rows = [...(first.data ?? [])];
  const lastPage = Math.min(first.last_page ?? 1, 20);
  for (let page = 2; page <= lastPage; page++) {
    const next = await queryFetch<Paginated<T>>(`${path}?page=${page}`);
    rows.push(...(next.data ?? []));
  }
  return rows;
}

const chatName = (u?: ChatUser | null) => {
  const full = [u?.first_name, u?.last_name].filter(Boolean).join(" ");
  return u?.display_name ?? (full || u?.name) ?? `کاربر #${u?.id ?? "?"}`;
};

export const ticketUserName = (t: AdminTicket) => {
  const full = [t.user?.first_name, t.user?.last_name].filter(Boolean).join(" ");
  return (
    t.user_name ||
    t.user?.display_name ||
    full ||
    `کاربر #${t.user_id ?? t.user?.id ?? "?"}`
  );
};

/** تیکتی که منتظر پاسخ پشتیبانی است */
export const ticketNeedsReply = (status: string) =>
  status === "pending" || status === "customer_replied";

/** فهرست یکپارچهٔ چت زنده: کاربران سایت + مکالمه‌های پیام‌رسان‌ها */
export function useChatEntries() {
  const siteQ = useQuery({
    queryKey: ["admin-chats"],
    queryFn: async () =>
      (await queryFetch<{ data: SiteConversation[] }>("/backend/admin/chats"))
        .data ?? [],
    // در طول رفرش دوره‌ای دادهٔ قبلی حفظ شود تا لیست خالی/فلش نشود
    placeholderData: (prev) => prev,
    refetchInterval: 30_000,
  });

  const msgQ = useQuery({
    queryKey: ["messaging-conversations"],
    queryFn: () => messagingApi.conversations({ per_page: 100 }),
    placeholderData: (prev) => prev,
    refetchInterval: 15_000,
  });

  const entries = useMemo<SupportEntry[]>(() => {
    const list: SupportEntry[] = [];
    for (const c of msgQ.data?.data ?? []) {
      const name =
        c.contact?.name?.trim() ||
        (c.contact?.username ? `@${c.contact.username}` : `چت #${c.platform_chat_id}`);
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
        name: chatName(c.user),
        platform: null,
        last: c.last_message ?? null,
        at: c.last_at ?? null,
        unread: c.unread,
      });
    }
    // ترتیب پایدار: با timestamps مساوی، ردیف‌ها بین رفرش‌ها جابه‌جا نشوند
    return list.sort(
      (a, b) => (b.at ?? "").localeCompare(a.at ?? "") || a.key.localeCompare(b.key)
    );
  }, [siteQ.data, msgQ.data]);

  return {
    entries,
    unread: entries.reduce((sum, e) => sum + (e.unread ?? 0), 0),
    // اسکلتون فقط وقتی هیچ داده‌ای نیست؛ در رفرش دوره‌ای فهرست جایگزین نشود
    isLoading: (siteQ.isPending || msgQ.isPending) && !siteQ.data && !msgQ.data,
  };
}

export function useSupportTickets() {
  const q = useQuery({
    queryKey: ["admin-support-tickets"],
    queryFn: () => fetchAllPages<AdminTicket>("/backend/admin/tickets"),
    staleTime: 30_000,
  });
  const tickets = q.data;
  const entries = useMemo<SupportEntry[]>(
    () =>
      (tickets ?? []).map((t) => ({
        key: `ticket-${t.id}`,
        source: "ticket",
        id: t.id,
        name: ticketUserName(t),
        platform: null,
        last: t.subject,
        at: t.updated_at ?? t.created_at ?? null,
        unread: ticketNeedsReply(t.status) ? 1 : 0,
      })),
    [tickets]
  );
  return {
    tickets: tickets ?? [],
    entries,
    unread: (tickets ?? []).filter((t) => ticketNeedsReply(t.status)).length,
    isLoading: q.isPending,
    isError: q.isError,
  };
}

export function useSupportContactMessages() {
  const q = useQuery({
    queryKey: ["admin-contact-messages"],
    queryFn: () => fetchAllPages<ContactMsg>("/backend/admin/contact-messages"),
    staleTime: 30_000,
  });
  const messages = q.data;
  const entries = useMemo<SupportEntry[]>(
    () =>
      (messages ?? []).map((m) => ({
        key: `contact-${m.id}`,
        source: "contact",
        id: m.id,
        name: m.name,
        platform: null,
        last: m.subject,
        at: m.created_at ?? null,
        unread: m.status === 0 ? 1 : 0,
      })),
    [messages]
  );
  return {
    messages: messages ?? [],
    entries,
    unread: (messages ?? []).filter((m) => m.status === 0).length,
    isLoading: q.isPending,
    isError: q.isError,
  };
}

export function useTicketMessages(id: number | null) {
  return useQuery({
    queryKey: ["admin-ticket-messages", id],
    queryFn: () =>
      queryFetch<{ data: TicketMessage[] }>(`/backend/admin/tickets/${id}/messages`),
    enabled: id != null,
    refetchInterval: 15_000,
  });
}

export function useContactMessage(id: number | null) {
  return useQuery({
    queryKey: ["admin-contact-message", id],
    queryFn: () => queryFetch<ContactMsg>(`/backend/admin/contact-messages/${id}`),
    enabled: id != null,
  });
}
