"use client";

/**
 * HumanLiveChat — چت انسانی کاربر-پشتیبان (مرحله ۶).
 * REST history + Reverb real-time. ویجت شناور سبک؛ وقتی Reverb در دسترس نیست، poll هر ۸ ثانیه.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api, isAuthed } from "@/lib/api/client";
import { isSupportHiddenOn } from "@/lib/supportVisibility";
import { cn } from "@/lib/utils";

interface ChatMsg {
  id: number;
  sender_role: "user" | "admin";
  body: string;
  created_at: string;
}

const STORE_PHONE = "09198808798";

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
    setAuthed(isAuthed());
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
            unsub = listenChat(userId, (payload) => {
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
      {/* آیکون یکتای پشتیبانی — منوی: چت هوشمند / چت زنده / تماس */}
      <button
        onClick={() => setMenuOpen((v) => !v)}
        aria-label="پشتیبانی"
        className={cn(
          "fixed bottom-24 left-5 z-50 flex size-14 items-center justify-center rounded-full bg-white text-ink shadow-[var(--shadow-overlay)] transition-transform hover:scale-105 md:bottom-8",
          aiChatOpen && "hidden",
        )}
      >
        {open || menuOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="30" height="30" viewBox="0 0 1024 1024" aria-hidden>
            <path fill="#0cbc8d" d="M 317.87 242.49 A 1.22 1.22 0.0 0 0 319.03 242.38 C 333.27 232.83 347.18 224.08 361.58 216.77 C 474.82 159.22 613.56 171.48 714.58 249.72 Q 754.70 280.78 783.76 322.19 Q 828.20 385.49 840.07 464.08 Q 844.08 490.68 843.18 521.87 Q 842.31 551.71 836.61 579.33 C 805.78 728.64 675.46 839.15 522.25 843.14 Q 430.30 845.54 350.77 801.44 C 285.58 765.30 232.65 705.58 204.88 636.41 Q 183.25 582.52 181.20 527.48 Q 180.89 518.98 180.82 481.00 Q 180.60 355.65 180.87 227.25 Q 180.88 225.99 181.13 214.47 Q 181.27 208.20 183.69 202.71 Q 191.82 184.24 212.41 181.12 C 224.06 179.36 233.90 184.30 243.38 190.16 C 267.26 204.94 291.50 222.99 316.08 241.50 Q 316.73 241.99 317.87 242.49 Z M 466.58 523.53 Q 415.38 472.60 414.20 471.38 Q 405.26 462.10 399.34 458.48 C 381.40 447.53 361.65 445.95 341.55 452.56 C 331.12 455.99 322.11 463.58 314.59 471.97 Q 309.75 477.38 306.41 485.08 C 295.56 510.07 298.78 535.95 316.63 556.23 Q 318.59 558.45 322.07 561.98 Q 356.78 597.13 422.44 662.23 C 436.29 675.96 456.28 683.04 475.63 680.13 Q 488.67 678.16 500.39 671.88 Q 504.13 669.87 506.19 667.94 Q 515.65 659.11 537.40 637.40 C 567.55 607.32 581.54 593.03 607.60 567.61 Q 634.17 541.69 663.82 511.07 Q 672.91 501.67 698.97 476.44 Q 707.60 468.09 710.18 464.74 Q 715.76 457.49 718.77 451.01 C 725.23 437.09 725.88 420.69 722.24 405.97 C 717.13 385.32 696.43 365.49 675.69 361.08 C 661.02 357.96 643.47 358.72 629.79 366.55 C 625.62 368.93 620.28 372.07 617.11 375.11 Q 608.73 383.14 599.79 392.04 Q 539.06 452.56 468.10 523.53 A 1.07 1.07 0.0 0 1 466.58 523.53 Z" />
          </svg>
        )}
      </button>

      {/* منوی پشتیبانی: چت هوشمند / چت زنده / تماس */}
      {menuOpen && !open && (
        <div className="fixed bottom-[10.5rem] left-5 z-50 w-60 overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-overlay)] md:bottom-[4.5rem]">
          <button
            onClick={() => {
              setMenuOpen(false);
              window.dispatchEvent(new Event("city:open-ai-chat"));
            }}
            className="flex w-full items-center gap-3 px-4 py-3.5 text-sm text-ink transition-colors hover:bg-surface-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-brand/10">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
  <path d="M13 8a1 1 0 0 1-2 0V4.75a1 1 0 0 1 2 0zm-9.75 4a1.25 1.25 0 0 1 1.25 1.25v2a1.25 1.25 0 0 1-1.25 1.25A1.25 1.25 0 0 1 2 15.25v-2A1.25 1.25 0 0 1 3.25 12m17.5 0A1.25 1.25 0 0 1 22 13.25v2a1.25 1.25 0 0 1-1.25 1.25a1.25 1.25 0 0 1-1.25-1.25v-2A1.25 1.25 0 0 1 20.75 12" fill="#2a6bc2" />
  <path fill="#e0412e" d="M10.25 3.5a1.75 1.75 0 0 1 3.5 0a1.75 1.75 0 0 1-3.5 0" />
  <path fill="#2a6bc2" d="M8 7.5h8a3.5 3.5 0 0 1 3.5 3.5v6a3.5 3.5 0 0 1-3.5 3.5H8A3.5 3.5 0 0 1 4.5 17v-6A3.5 3.5 0 0 1 8 7.5" />
  <path fill="#f2b33d" d="M7 13.5a2 2 0 0 1 4 0a2 2 0 0 1-4 0m6 0a2 2 0 0 1 4 0a2 2 0 0 1-4 0" />
  <path fill="#f3ebdd" d="M10.25 17h3.5a.75.75 0 0 1 .75.75a.75.75 0 0 1-.75.75h-3.5a.75.75 0 0 1-.75-.75a.75.75 0 0 1 .75-.75" />
</svg>
            </span>
            چت هوشمند
          </button>
          <button
            onClick={() => {
              setMenuOpen(false);
              setOpen(true);
            }}
            className="flex w-full items-center gap-3 border-t border-border-subtle/60 px-4 py-3.5 text-sm text-ink transition-colors hover:bg-surface-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-brand/10 text-brand">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 16a8.944 8.944 0 1 1 4 4l-5 1Zm4-6h8m-8 4h5" />
              </svg>
            </span>
            چت زنده
          </button>
          <a
            href={`tel:${STORE_PHONE}`}
            className="flex w-full items-center gap-3 border-t border-border-subtle/60 px-4 py-3.5 text-sm text-ink transition-colors hover:bg-surface-muted"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-[#2F9A62]/15 text-[#2F9A62]">
              <svg width="18" height="18" viewBox="0 0 24 24">
                <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
                  <path strokeDasharray="62" d="M8 3c0.5 0 2.5 4.5 2.5 5c0 1 -1.5 2 -2 3c-0.5 1 0.5 2 1.5 3c0.39 0.39 2 2 3 1.5c1 -0.5 2 -2 3 -2c0.5 0 5 2 5 2.5c0 2 -1.5 3.5 -3 4c-1.5 0.5 -2.5 0.5 -4.5 0c-2 -0.5 -3.5 -1 -6 -3.5c-2.5 -2.5 -3 -4 -3.5 -6c-0.5 -2 -0.5 -3 0 -4.5c0.5 -1.5 2 -3 4 -3Z">
                    <animate fill="freeze" attributeName="stroke-dashoffset" dur="0.6s" values="62;0" />
                    <animateTransform attributeName="transform" dur="2.7s" keyTimes="0;0.035;0.07;0.105;0.14;0.175;0.21;0.245;0.28;1" repeatCount="indefinite" type="rotate" values="0 12 12;15 12 12;0 12 12;-12 12 12;0 12 12;12 12 12;0 12 12;-15 12 12;0 12 12;0 12 12" />
                  </path>
                  <path strokeDasharray="6" strokeDashoffset="6" d="M15.76 8.28c-0.5 -0.51 -1.1 -0.93 -1.76 -1.24M15.76 8.28c0.49 0.49 0.9 1.08 1.2 1.72">
                    <animate attributeName="stroke-dashoffset" begin="0.7s" dur="2.7s" keyTimes="0;0.15;0.3;1" repeatCount="indefinite" values="6;0;6;6" />
                  </path>
                  <path strokeDasharray="8" strokeDashoffset="8" d="M18.67 5.35c-1 -1 -2.26 -1.73 -3.67 -2.1M18.67 5.35c0.99 1 1.72 2.25 2.08 3.65">
                    <animate attributeName="stroke-dashoffset" begin="1s" dur="2.7s" keyTimes="0;0.15;0.3;1" repeatCount="indefinite" values="8;0;8;8" />
                  </path>
                </g>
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
