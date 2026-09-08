"use client";

/**
 * HumanLiveChat — چت انسانی کاربر-پشتیبان (مرحله ۶).
 * REST history + Reverb real-time. ویجت شناور سبک؛ وقتی Reverb در دسترس نیست، poll هر ۸ ثانیه.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { api, getToken } from "@/lib/api/client";
import { listenChat } from "@/lib/realtime/echo";
import { cn } from "@/lib/utils";

interface ChatMsg {
  id: number;
  sender_role: "user" | "admin";
  body: string;
  created_at: string;
}

export function HumanLiveChat() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [authed, setAuthed] = useState(false);

  useEffect(() => setAuthed(Boolean(getToken())), [open]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.get("/user/chat");
      setMsgs(Array.isArray(res.data?.data) ? res.data.data : []);
    } catch {
      /* silent — history optional */
    }
  }, []);

  // history + realtime + fallback polling
  useEffect(() => {
    if (!open || !authed) return;
    loadHistory();

    let unsub: (() => void) | null = null;
    try {
      unsub = listenChat(0, getToken() ?? "", (payload) => {
        const incoming: ChatMsg = {
          id: Date.now(),
          sender_role: payload.sender_role === "admin" ? "admin" : "user",
          body: payload.body,
          created_at: payload.created_at,
        };
        setMsgs((prev) => [...prev, incoming]);
      });
    } catch {
      /* echo unavailable → polling below */
    }

    const poll = setInterval(loadHistory, 8000); // fallback when Reverb down
    return () => {
      unsub?.();
      clearInterval(poll);
    };
  }, [open, authed, loadHistory]);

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

  return (
    <>
      {/* launcher */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="چت با پشتیبانی"
        className="fixed bottom-5 left-5 z-50 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-[var(--shadow-overlay)] transition-transform hover:scale-105"
      >
        {open ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M21 12a8 8 0 01-8 8H4l1.5-3A8 8 0 1121 12z" />
          </svg>
        )}
      </button>

      {/* panel */}
      {open && (
        <div className="fixed bottom-22 left-5 z-50 flex h-[28rem] w-[22rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-overlay)]">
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
