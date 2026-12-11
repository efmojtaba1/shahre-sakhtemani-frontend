"use client";

/**
 * Live chat connection (مرحله ۶) — Laravel Echo + Reverb (Pusher protocol).
 * کانال خصوصی chat.{userId} — رویداد ChatMessageSent.
 */
import Echo from "laravel-echo";
import Pusher from "pusher-js";
import { backendUrlFor } from "@/lib/query/fetcher";

let echo: Echo<"reverb"> | null = null;

export function getEcho(token: string): Echo<"reverb"> | null {
  if (echo) return echo;

  const key = process.env.NEXT_PUBLIC_REVERB_KEY;
  if (!key) return null;

  if (typeof window !== "undefined") {
    (window as unknown as { Pusher: typeof Pusher }).Pusher = Pusher;
  }

  echo = new Echo({
    broadcaster: "reverb",
    key,
    wsHost: process.env.NEXT_PUBLIC_REVERB_HOST ?? "127.0.0.1",
    wsPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    wssPort: Number(process.env.NEXT_PUBLIC_REVERB_PORT ?? 8080),
    forceTLS: (process.env.NEXT_PUBLIC_REVERB_SCHEME ?? "http") === "https",
    enabledTransports: ["ws", "wss"],
    // پیش‌فرض Echo مسیر /broadcasting/auth روی همین دامنه فرانت است که
    // وجود ندارد؛ مسیر واقعی در بک‌اند Laravel ثبت شده (/api/broadcasting/auth).
    authEndpoint: backendUrlFor("/backend/broadcasting/auth"),
    auth: {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    },
  });

  return echo;
}

/** گوش دادن به پیام‌های جدید — unsubscribe را برمی‌گرداند */
export function listenChat(
  userId: number,
  token: string,
  handler: (payload: { body: string; sender_role: string; created_at: string }) => void,
): (() => void) | null {
  const e = getEcho(token);
  if (!e) return null;

  const channel = e.private(`chat.${userId}`);
  channel.listen(".ChatMessageSent", handler);

  return () => {
    channel.stopListening(".ChatMessageSent");
  };
}
