"use client";

/**
 * HumanLiveChat — چت انسانی کاربر-پشتیبان (مرحله ۶).
 * REST history + Reverb real-time. ویجت شناور سبک؛ وقتی Reverb در دسترس نیست، poll هر ۸ ثانیه.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { API_BASE_URL, api, isAuthed } from "@/lib/api/client";
import { isSupportHiddenOn } from "@/lib/supportVisibility";
import { cn } from "@/lib/utils";

interface ChatMsg {
  id: number;
  sender_role: "user" | "admin";
  body: string;
  created_at: string;
  attachment_path?: string | null;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  attachment_url?: string | null;
}

const STORE_PHONE = "09198808798";

/** همان انواع فایلی که سرور پشتیبانی می‌پذیرد (هم‌خوان با accept در پنل ادمین) */
const FILE_ACCEPT =
  "image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z,.txt,.csv,.json";

interface PendingAttachment {
  path: string;
  name: string;
  mime: string;
}

/** مقایسهٔ سبک دو فهرست پیام — برای جلوگیری از رندر/اسکرول بی‌مورد در پول */
const sameMsgs = (a: ChatMsg[], b: ChatMsg[]) =>
  a.length === b.length &&
  a.every(
    (m, i) =>
      m.id === b[i].id &&
      m.body === b[i].body &&
      m.sender_role === b[i].sender_role &&
      m.attachment_path === b[i].attachment_path
  );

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
  // فایل انتخاب‌شده تا لحظه ارسال؛ بعد از ارسال پاک می‌شود تا به پیام بعدی نچسبد
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const msgsRef = useRef<HTMLDivElement>(null);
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
                body: payload.body ?? "",
                created_at: payload.created_at,
                attachment_path: payload.attachment_path ?? null,
                attachment_name: payload.attachment_name ?? null,
                attachment_mime: payload.attachment_mime ?? null,
              };
              setMsgs((prev) => [...prev, incoming]);
              if (incoming.sender_role === "admin") {
                readAdminCount += 1;
                api.post("/user/chat/read").catch(() => {});
              }
            });
          } catch {
            /* echo unavailable → polling */
          }
        })
        .catch(() => {});
    };

    // هر پیام تازهٔ ادمین که دیده شود خوانده علامت می‌خورد؛ نه فقط اولین بار.
    // (پنل ادمین با read_at تیک دوم را نشان می‌دهد)
    let readAdminCount = 0;
    const markRead = (messages: ChatMsg[]) => {
      const count = messages.filter((m) => m.sender_role === "admin").length;
      if (count <= readAdminCount) return;
      readAdminCount = count;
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
        // فقط اگر پیام تازه‌ای هست state عوض شود؛ وگرنه هر ۸ ثانیه یک رندر و
        // اسکرول بی‌مورد (فلش) رخ می‌دهد
        setMsgs((prev) => (sameMsgs(prev, res.messages) ? prev : res.messages));
        markRead(res.messages);
      });
    }, 8000); // fallback when Reverb down

    return () => {
      cancelled = true;
      unsub?.();
      clearInterval(poll);
    };
  }, [open, authed, fetchHistory]);

  /** آپلود فایل با XHR تا درصد پیشرفت هم نمایش داده شود */
  const pickFile = (file: File) => {
    setError(null);
    setUploading(true);
    setProgress(0);
    const form = new FormData();
    form.append("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_BASE_URL}/user/chat/attachments`);
    xhr.withCredentials = true;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.timeout = 120_000;
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const payload = JSON.parse(xhr.responseText || "{}") as {
          data?: PendingAttachment;
          message?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && payload.data) {
          setAttachment({
            path: payload.data.path,
            name: payload.data.name || file.name,
            mime: payload.data.mime || file.type || "application/octet-stream",
          });
        } else {
          setError(payload.message ?? "آپلود فایل انجام نشد");
        }
      } catch {
        setError("آپلود فایل انجام نشد");
      } finally {
        setUploading(false);
        setProgress(null);
      }
    };
    xhr.onerror = () => {
      setError("خطا در ارتباط با سرور");
      setUploading(false);
      setProgress(null);
    };
    xhr.ontimeout = () => {
      setError("زمان آپلود فایل تمام شد");
      setUploading(false);
      setProgress(null);
    };
    xhr.send(form);
  };

  const send = async () => {
    const body = text.trim();
    if ((!body && !attachment) || uploading) return;
    setSending(true);
    setError(null);
    try {
      const res = await api.post("/user/chat", {
        body,
        ...(attachment ? { attachment } : {}),
      });
      const saved: ChatMsg = res.data?.data ?? {
        id: Date.now(),
        sender_role: "user" as const,
        body,
        created_at: new Date().toISOString(),
        attachment_path: attachment?.path ?? null,
        attachment_name: attachment?.name ?? null,
        attachment_mime: attachment?.mime ?? null,
      };
      setMsgs((prev) => [...prev, saved]);
      setText("");
      // پیوست ارسال‌شده نباید با پیام بعدی دوباره برود (مثل کپشن ناخواسته روی عکس قبلی)
      setAttachment(null);
    } catch {
      setError("ارسال نشد — دوباره تلاش کنید");
    } finally {
      setSending(false);
    }
  };

  // اسکرول نرم فقط داخل خود پنل (scrollIntoView می‌توانست کل صفحه را بکشد)
  useEffect(() => {
    const el = msgsRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs.length, open]);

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
        onClick={() => {
          // شبیه چت زنده: ضربدر شناور همان پنلِ باز را می‌بندد.
          if (aiChatOpen) {
            window.dispatchEvent(new Event("city:close-ai-chat"));
            return;
          }
          if (open) {
            setOpen(false);
            setMenuOpen(false);
            return;
          }
          setMenuOpen((v) => !v);
        }}
        aria-label={aiChatOpen ? "بستن چت هوشمند" : "پشتیبانی"}
        className="fixed bottom-24 left-5 z-50 flex size-14 items-center justify-center rounded-full bg-white text-ink shadow-[var(--shadow-overlay)] transition-transform hover:scale-105 md:bottom-8"
      >
        {open || menuOpen || aiChatOpen ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        ) : (
          <svg width="30" height="30" viewBox="0 0 48 48" aria-hidden>
            <path d="M0 0h48v48H0z" fill="none" />
            <g fill="none" strokeWidth={3}>
              <path fill="#8fbffa" d="M41.197 35.783C42.881 35.362 44 33.825 44 32.09v-6.178c0-1.736-1.119-3.274-2.803-3.695c-1.626-.407-3.762-.864-5.862-1.084c-1.438-.151-2.704.692-2.943 2.117C32.182 24.494 32 26.341 32 29c0 2.66.183 4.507.392 5.75c.24 1.425 1.505 2.268 2.943 2.118c2.1-.22 4.236-.678 5.862-1.085m-34.394 0C5.119 35.362 4 33.825 4 32.09v-6.178c0-1.736 1.119-3.274 2.803-3.695c1.626-.407 3.762-.864 5.862-1.084c1.438-.151 2.704.692 2.943 2.117c.21 1.244.392 3.091.392 5.75c0 2.66-.183 4.507-.392 5.75c-.24 1.425-1.505 2.268-2.943 2.118c-2.1-.22-4.236-.678-5.862-1.085" />
              <path fill="#fff" d="M4 23C4 11.954 12.954 3 24 3s20 8.954 20 20v2.912c0-1.736-1.119-3.274-2.803-3.695c-.944-.236-2.06-.49-3.241-.704C37.386 14.51 31.356 9 24 9s-13.386 5.51-13.956 12.513a51 51 0 0 0-3.241.704C5.119 22.638 4 24.176 4 25.912z" />
              <path stroke="#2859c5" strokeLinecap="round" strokeLinejoin="round" d="M24 45c14.5 0 20-3 20-14M6.803 35.783C5.119 35.362 4 33.825 4 32.09v-6.178c0-1.736 1.119-3.274 2.803-3.695c1.626-.407 3.762-.864 5.862-1.084c1.438-.151 2.704.692 2.943 2.117c.21 1.244.392 3.091.392 5.75c0 2.66-.183 4.507-.392 5.75c-.24 1.425-1.505 2.268-2.943 2.118c-2.1-.22-4.236-.678-5.862-1.085" />
              <path stroke="#2859c5" strokeLinecap="round" strokeLinejoin="round" d="M41.197 35.783C42.881 35.362 44 33.825 44 32.09v-6.178c0-1.736-1.119-3.274-2.803-3.695c-1.626-.407-3.762-.864-5.862-1.084c-1.438-.151-2.704.692-2.943 2.117C32.182 24.494 32 26.341 32 29c0 2.66.183 4.507.392 5.75c.24 1.425 1.505 2.268 2.943 2.118c2.1-.22 4.236-.678 5.862-1.085" />
              <path stroke="#2859c5" strokeLinecap="round" strokeLinejoin="round" d="M44 25.911V23c0-11.046-8.954-20-20-20S4 11.954 4 23v2.911m33.956-4.398C37.386 14.51 31.356 9 24 9s-13.386 5.51-13.956 12.513" />
            </g>
          </svg>
        )}
      </button>

      {/* منوی پشتیبانی: چت هوشمند / چت زنده / تماس */}
      {menuOpen && !open && (
        <div className="fixed bottom-[10.5rem] left-5 z-50 w-60 overflow-hidden rounded-2xl bg-white shadow-[var(--shadow-overlay)] md:bottom-[6.5rem]">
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
        <div className="fixed bottom-[10.5rem] left-5 z-50 flex h-[28rem] w-[22rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-overlay)] md:bottom-[6.5rem]">
          {/* header */}
          <div className="bg-gradient-to-l from-header-from to-header-to px-5 py-4 text-white">
            <p className="text-sm font-bold">پشتیبانی شهر ساختمانی</p>
            <p className="mt-0.5 text-xs text-white/80">معمولاً زیر ۵ دقیقه پاسخ می‌دهیم</p>
          </div>

          {/* messages */}
          <div ref={msgsRef} className="flex-1 space-y-3 overflow-y-auto bg-surface-muted p-4">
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
                    {m.attachment_path && (
                      <div className="mb-1">
                        {(m.attachment_mime ?? "").startsWith("image/") ? (
                          <a
                            href={m.attachment_url ?? `/uploads/${m.attachment_path}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={m.attachment_url ?? `/uploads/${m.attachment_path}`}
                              alt={m.attachment_name ?? "پیوست"}
                              className="max-h-44 max-w-full rounded-lg"
                            />
                          </a>
                        ) : (
                          <a
                            href={m.attachment_url ?? `/uploads/${m.attachment_path}`}
                            target="_blank"
                            rel="noreferrer"
                            className="underline"
                          >
                            📎 {m.attachment_name ?? "دانلود پیوست"}
                          </a>
                        )}
                      </div>
                    )}
                    {m.body}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* input */}
          {authed && (
            <div className="border-t border-border-subtle p-3">
              {attachment && (
                <div className="mb-2 flex items-center gap-2 rounded-xl bg-field px-3 py-1.5 text-xs text-ink">
                  <span className="truncate">📎 {attachment.name}</span>
                  <button
                    onClick={() => setAttachment(null)}
                    aria-label="حذف پیوست"
                    className="ml-auto text-ink-faint hover:text-danger"
                  >
                    ✕
                  </button>
                </div>
              )}
              <div className="flex gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={FILE_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = ""; // انتخاب دوباره همان فایل هم رویداد بدهد
                  if (file) pickFile(file);
                }}
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading || sending}
                aria-label="پیوست فایل"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-field text-ink-secondary disabled:opacity-50"
              >
                {uploading ? (
                  <span className="text-[10px]">{progress ?? 0}٪</span>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                  </svg>
                )}
              </button>
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="پیام خود را بنویسید..."
                className="h-11 flex-1 rounded-full bg-field px-4 text-sm outline-none"
              />
              <button
                onClick={send}
                disabled={sending || uploading || (!text.trim() && !attachment)}
                aria-label="ارسال"
                className="flex size-11 items-center justify-center rounded-full bg-brand text-white disabled:opacity-50"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                </svg>
              </button>
              </div>
            </div>
          )}
          {error && <p className="px-4 pb-2 text-xs text-danger">{error}</p>}
        </div>
      )}
    </>
  );
}
