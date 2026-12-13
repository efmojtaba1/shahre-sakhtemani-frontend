/**
 * کلاینت تایپ‌دار صندوق ورودی پیام‌رسان‌ها (/admin/messaging/*).
 * همه متدها Bearer token را از queryFetch می‌گیرند.
 */
import { queryFetch } from "@/lib/query/fetcher";

export type MessagingPlatform = "telegram" | "bale" | "rubika" | "whatsapp" | "instagram" | "eitaa" | "soroush";

export interface MessagingChannel {
  id: number;
  name: string;
  platform: MessagingPlatform;
  api_base: string | null;
  is_active: boolean;
  conversations_count?: number;
  webhook_url: string | null;
  last_error: string | null;
  last_error_at: string | null;
}

export interface MessagingContact {
  id: number;
  channel_id: number;
  platform_user_id: string;
  name: string | null;
  username: string | null;
  phone: string | null;
}

export interface MessagingMessage {
  id: number;
  conversation_id: number;
  direction: "incoming" | "outgoing";
  type: string;
  body: string | null;
  attachments: Array<Record<string, unknown>> | null;
  status: "received" | "pending" | "sent" | "failed";
  error: string | null;
  created_at: string;
}

export interface MessagingConversation {
  id: number;
  channel_id: number;
  contact_id: number;
  platform_chat_id: string;
  status: "open" | "closed";
  assigned_user_id: number | null;
  unread_count: number;
  last_message_at: string | null;
  channel?: Pick<MessagingChannel, "id" | "name" | "platform"> | null;
  contact?: MessagingContact | null;
  last_message?: MessagingMessage | null;
}

export interface ConversationsPage {
  data: MessagingConversation[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface ConversationThread {
  data: {
    conversation: MessagingConversation;
    messages: MessagingMessage[];
  };
}

const post = <T>(path: string, body?: unknown) =>
  queryFetch<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const patch = <T>(path: string, body: unknown) =>
  queryFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) });

export const messagingApi = {
  // ── کانال‌ها ──
  channels: () => queryFetch<{ data: MessagingChannel[] }>("/backend/admin/messaging/channels"),

  createChannel: (payload: {
    name: string;
    platform: MessagingPlatform;
    bot_token: string;
    api_base?: string;
  }) => post<{ data: MessagingChannel }>("/backend/admin/messaging/channels", payload),

  updateChannel: (
    id: number,
    payload: Partial<{ name: string; bot_token: string; api_base: string | null; is_active: boolean }>,
  ) => patch<{ data: MessagingChannel }>(`/backend/admin/messaging/channels/${id}`, payload),

  deleteChannel: (id: number) =>
    queryFetch<{ message: string }>(`/backend/admin/messaging/channels/${id}`, { method: "DELETE" }),

  registerWebhook: (id: number) =>
    post<{ data: { webhook_url: string } }>(`/backend/admin/messaging/channels/${id}/webhook`),

  verifyChannel: (id: number) =>
    post<{ data: { id?: number; username?: string; first_name?: string } }>(
      `/backend/admin/messaging/channels/${id}/verify`,
    ),

  // ── مکالمه‌ها ──
  conversations: (
    params: { channel_id?: number; status?: string; unread_only?: boolean; per_page?: number } = {},
  ) => {
    const qs = new URLSearchParams();
    if (params.channel_id) qs.set("channel_id", String(params.channel_id));
    if (params.status) qs.set("status", params.status);
    if (params.unread_only) qs.set("unread_only", "1");
    if (params.per_page) qs.set("per_page", String(params.per_page));
    const q = qs.toString();
    return queryFetch<ConversationsPage>(`/backend/admin/messaging/conversations${q ? `?${q}` : ""}`);
  },

  thread: (id: number) =>
    queryFetch<ConversationThread>(`/backend/admin/messaging/conversations/${id}`),

  reply: (
    id: number,
    body: string,
    attachment?: { path: string; name?: string | null; mime?: string | null } | null,
  ) =>
    post<{ data: MessagingMessage }>(`/backend/admin/messaging/conversations/${id}/reply`, {
      body,
      ...(attachment ? { attachment } : {}),
    }),

  /** ویرایش متن پیام فقط در رکورد پنل (پیام ارسال‌شده به پلتفرم تغییر نمی‌کند) */
  updateMessage: (messageId: number, body: string) =>
    patch<{ data: MessagingMessage }>(`/backend/admin/messaging/messages/${messageId}`, { body }),

  deleteMessage: (messageId: number) =>
    queryFetch<{ message: string }>(`/backend/admin/messaging/messages/${messageId}`, {
      method: "DELETE",
    }),

  updateConversation: (id: number, payload: { status?: "open" | "closed"; assigned_user_id?: number | null }) =>
    patch<{ data: MessagingConversation }>(`/backend/admin/messaging/conversations/${id}`, payload),
};
