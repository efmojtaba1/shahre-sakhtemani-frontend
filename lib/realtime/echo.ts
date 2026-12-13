"use client";

/**
 * Live chat connection (مرحله ۶) — Laravel Echo + Reverb (Pusher protocol).
 * کانال خصوصی chat.{userId} — رویداد ChatMessageSent.
 * احراز کانال با کوکی httpOnly نشست انجام می‌شود (نه هدر Authorization).
 */
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { backendUrlFor } from "@/lib/query/fetcher";

let echo: Echo<"reverb"> | null = null;

export function getEcho(): Echo<"reverb"> | null {
  if (echo) return echo;

  const key = process.env.NEXT_PUBLIC_REVERB_KEY;
  if (!key) return null;

  if (typeof window !== "undefined") {
    (window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;
  }

  // پیش‌فرض Echo مسیر /broadcasting/auth روی همین دامنه فرانت است که
  // وجود ندارد؛ مسیر واقعی در بک‌اند Laravel ثبت شده (/api/broadcasting/auth).
  const authEndpoint = backendUrlFor("/backend/broadcasting/auth");

  echo = new Echo({
    broadcaster: "reverb",
    key,
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "127.0.0.1",
    wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    forceTLS: (process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http") === "https",
    enabledTransports: ["ws", "wss"],
    authEndpoint,
    // توکن در کوکی httpOnly است؛ آن را دستی نمی‌خوانیم و مرورگر با
    // credentials کوکی را همراه درخواست authorize می‌فرستد.
    authorizer: (channel) => ({
      authorize: (socketId, callback) => {
        fetch(authEndpoint, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            socket_id: socketId,
            channel_name: channel.name,
          }),
        })
          .then(async (response) => {
            if (!response.ok) {
              throw new Error(`Broadcast auth failed: ${response.status}`);
            }
            callback(null, await response.json());
          })
          .catch((error: Error) => callback(error, null));
      },
    }),
  });

  return echo;
}

/** گوش دادن به پیام‌های جدید — unsubscribe را برمی‌گرداند */
export function listenChat(
  userId: number,
  handler: (payload: {
    body: string;
    sender_role: string;
    created_at: string;
    attachment_path?: string | null;
    attachment_name?: string | null;
    attachment_mime?: string | null;
  }) => void,
): (() => void) | null {
  const e = getEcho();
  if (!e) return null;

  const channel = e.private(`chat.${userId}`);
  channel.listen(".ChatMessageSent", handler);

  return () => {
    channel.stopListening(".ChatMessageSent");
  };
}
