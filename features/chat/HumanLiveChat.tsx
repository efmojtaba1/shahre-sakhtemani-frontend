"use client";

/**
 * HumanLiveChat — چت انسانی کاربر-پشتیبان (مرحله ۶).
 * REST history + Reverb real-time. ویجت شناور سبک؛ وقتی Reverb در دسترس نیست، poll هر ۸ ثانیه.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api, getToken } from "@/lib/api/client";
import { isSupportHiddenOn } from "@/lib/supportVisibility";
import { cn } from "@/lib/utils";

interface ChatMsg {
  id: number;
  sender_role: "user" | "admin";
  body: string;
  created_at: string;
}

const STORE_PHONE = "09198808798";
const STORE_PHONE_INTL = "989198808798";

export function HumanLiveChat() {
  const pathname = usePathname();
  const hidden = isSupportHiddenOn(pathname);
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /** وقتی باکس «دستیار هوشمند» باز است، دکمه پشتیبانی مخفی می‌شود (روی فرم چت نیفتد) */
  const [aiChatOpen, setAiChatOpen] = useState(false);

  useEffect(() => {
    const onState = (e: Event) => {
      const v = Boolean((e as CustomEvent).detail);
      setAiChatOpen(v);
      if (v) { setOpen(false); setMenuOpen(false); } // هم‌پوشانی دو پنل چت
    };
    window.addEventListener("city:ai-chat-state", onState);
    return () => window.removeEventListener("city:ai-chat-state", onState);
  }, []);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [authed, setAuthed] = useState(false);

  // همگام‌سازی وضعیت لاگین با تغییر open — adjust-state-during-render (بجای setState همگام در effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    setAuthed(Boolean(getToken()));
  }

  // باز شدن از منوی پشتیبانی (لانچر مستقل حذف شد — فقط یک آیکون پشتیبانی داریم)
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("city:open-live-chat", onOpen);
    return () => window.removeEventListener("city:open-live-chat", onOpen);
  }, []);

  // تاریخچهٔ چت — فقط داده برمی‌گرداند؛ setState در ادامهٔ .then انجام می‌شود (نه همگام در effect)
  const fetchHistory = useCallback(async () => {
    try {
      const res = await api.get("/user/chat");
      const userId = Number(res.data?.user_id);
      return {
        messages: Array.isArray(res.data?.data) ? res.data.data : [],
        userId: Number.isFinite(userId) && userId > 0 ? userId : null,
      };
    } catch {
      return null; /* silent — history optional */
    }
  }, []);

  // history + realtime + fallback polling
  useEffect(() => {
    if (!open || !authed) return;
    let cancelled = false;
    let unsub: (() => void) | null = null;

    const subscribe = (userId: number) => {
      // echo/pusher فقط وقتی چت باز است دانلود می‌شود (dynamic import)
      import("@/lib/realtime/echo")
        .then(({ listenChat }) => {
          if (cancelled || unsub) return;
          try {
            unsub = listenChat(userId, getToken() ?? "", (payload) => {
              const incoming: ChatMsg = {
                id: Date.now(),
                sender_role: payload.sender_role === "admin" ? "admin" : "user",
                body: payload.body,
                created_at: payload.created_at,
              };
              setMsgs((prev) => [...prev, incoming]);
            });
          } catch {
            /* echo unavailable → polling */
          }
        })
        .catch(() => {});
    };

    let readSent = false;
    const markRead = (messages: ChatMsg[]) => {
      if (readSent || !messages.some((m) => m.sender_role === "admin")) return;
      readSent = true;
      // خوانده‌شدن پیام‌های ادمین (شمارندهٔ «پیام جدید» در پنل ادمین صفر می‌شود)
      api.post("/user/chat/read").catch(() => {});
    };

    fetchHistory().then((res) => {
      if (!res || cancelled) return;
      setMsgs(res.messages);
      markRead(res.messages);
      if (res.userId) subscribe(res.userId);
    });

    const poll = setInterval(() => {
      fetchHistory().then((res) => {
        if (res === null) return;
        setMsgs(res.messages);
        markRead(res.messages);
      });
    }, 8000); // fallback when Reverb down

    return () => {
      cancelled = true;
      unsub?.();
      clearInterval(poll);
    };
  }, [open, authed, fetchHistory]);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await api.post("/user/chat", { body: text.trim() });
      const saved: ChatMsg = res.data?.data ?? { id: Date.now(), sender_role: "user" as const, body: text, created_at: new Date().toISOString() };
      setMsgs((prev) => [...prev, saved]);
      setText("");
    } catch {
      setError("ارسال نشد — دوباره تلاش کنید");
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  // در صفحات احراز هویت: بستن هر پنل باز و مخفی کردن کامل ویجت — adjust-state-during-render (بجای setState همگام در effect)
  const [prevHidden, setPrevHidden] = useState(hidden);
  if (hidden !== prevHidden) {
    setPrevHidden(hidden);
    if (hidden) {
      setOpen(false);
      setMenuOpen(false);
    }
  }

  if (hidden) return null;

  return (
    <>
      {/* آیکون یکتای پشتیبانی — منوی: چت هوشمند / واتساپ / تماس */}
      <button
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="پشتیبانی"
        className={cn(
          "fixed bottom-24 left-5 z-50 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-[var(--shadow-overlay)] transition-transform hover:scale-105 md:bottom-8",
          aiChatOpen && "hidden",
        )}
      >
        {open || menuOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M21 12a8 8 0 01-8 8H4l1.5-3A8 8 0 1121 12z" />
          </svg>
        )}
      </button>

      {/* منوی پشتیبانی: چت هوشمند / واتساپ / تماس */}
      {menuOpen && !open && (
        <div className="fixed bottom-[10.5rem] left-5 z-50 w-60 overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-overlay)] md:bottom-[4.5rem]">
          <button
            onClick={() => {
              setMenuOpen(false);
              window.dispatchEvent(new Event("city:open-ai-chat"));
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-sm text-ink transition-colors hover:bg-surface-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                <path d="M12 3l1.9 4.2L18 9l-4.1 1.8L12 15l-1.9-4.2L6 9l4.1-1.8L12 3z" />
                <path d="M19 14l.8 1.7 1.7.8-1.7.8L19 19l-.8-1.7-1.7-.8 1.7-.8L19 14z" />
              </svg>
            </span>
            چت هوشمند
          </button>
          <a
            href={`https://wa.me/${STORE_PHONE_INTL}`}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center gap-3 border-t border-border-subtle/60 px-4 py-3.5 text-sm text-ink transition-colors hover:bg-surface-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-[#25D366]/15 text-[#1da851]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1-.2.3-.6.8-.8 1-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4 0-.5.1-.7l.4-.5c.1-.2.2-.3.3-.5v-.5c0-.1-.6-1.4-.8-1.9-.2-.5-.4-.4-.6-.5h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9.6.3 1.1.4 1.5.6.6.2 1.2.2 1.6.1.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2 0-.1-.2-.2-.5-.3z" />
              </svg>
            </span>
            چت واتساپ
          </a>
          <a
            href={`tel:${STORE_PHONE}`}
            className="flex w-full items-center gap-3 border-t border-border-subtle/60 px-4 py-3.5 text-sm text-ink transition-colors hover:bg-surface-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-[#2F9A62]/15 text-[#2F9A62]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.4 2.1L8.1 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.6 1.9z" />
              </svg>
            </span>
            تماس با فروشگاه
          </a>
        </div>
      )}

      {/* panel */}
      {open && (
        <div className="fixed bottom-[10.5rem] left-5 z-50 flex h-[28rem] w-[22rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-overlay)] md:bottom-[4.5rem]">
          {/* header */}
          <div className="bg-gradient-to-l from-header-from to-header-to px-5 py-4 text-white">
            <p className="text-sm font-bold">پشتیبانی شهر ساختمانی</p>
            <p className="mt-0.5 text-xs text-white/80">معمولاً زیر ۵ دقیقه پاسخ می‌دهیم</p>
          </div>

          {/* messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-surface-muted p-4">
            {!authed ? (
              <p className="pt-16 text-center text-sm text-ink-secondary">برای گفتگو ابتدا <a href="/login" className="font-bold text-brand">وارد شوید</a></p>
            ) : msgs.length === 0 ? (
              <p className="pt-16 text-center text-sm text-ink-secondary">سلام! سوال خود را بپرسید 👋</p>
            ) : (
              msgs.map((m) => (
                <div key={m.id} className={cn("flex", m.sender_role === "user" ? "justify-start" : "justify-end")}>
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3.5 py-2.5 text-sm leading-6",
                      m.sender_role === "user" ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-white text-ink shadow-sm",
                    )}
                  >
                    {m.body}
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {/* input */}
          {authed && (
            <div className="flex gap-2 border-t border-border-subtle p-3">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="پیام خود را بنویسید..."
                className="h-11 flex-1 rounded-full bg-field px-4 text-sm outline-none"
              />
              <button
                onClick={send}
                disabled={sending || !text.trim()}
                aria-label="ارسال"
                className="flex size-11 items-center justify-center rounded-full bg-brand text-white disabled:opacity-50"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
            </div>
          )}
          {error && <p className="px-4 pb-2 text-xs text-danger">{error}</p>}
        </div>
      )}
    </>
  );
}
