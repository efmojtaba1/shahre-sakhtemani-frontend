"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { aiApi, type ChatMessage } from "@/lib/api/ai";
import { isSupportHiddenOn } from "@/lib/supportVisibility";
import { cn } from "@/lib/utils";

/**
 * AI building advisor — floating chat widget (all pages):
 * user asks anything about building materials → expert answer in Persian.
 * Backend: POST /ai/chat (Laravel proxy to LLM; key server-side).
 * Offline → friendly hint that the service is being connected.
 */
const SUGGESTIONS = [
  "برای فونداسیون ۵ طبقه چه سیمانی بخرم؟",
  "تفاوت سیمان تیپ ۲ و تیپ ۵ چیست؟",
  "برای ۱۰۰ متر دیوارچینی چند سفال تیغه ۱۰ لازم است؟",
  "گچ روکار و زیرکار را کجا استفاده کنیم؟",
];

export function AiAssistant() {
  const pathname = usePathname();
  const hidden = isSupportHiddenOn(pathname);
  const [open, setOpen] = useState(false);

  // باز شدن از منوی پشتیبانی (لانچر مستقل حذف شد)
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("city:open-ai-chat", onOpen);
    return () => window.removeEventListener("city:open-ai-chat", onOpen);
  }, []);

  // اطلاع‌رسانی وضعیت باز/بسته به ویجت پشتیبانی → دکمه شناور پشت باکس چت نماند
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("city:ai-chat-state", { detail: open }));
  }, [open]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "سلام! 👋 من دستیار هوشمند شهر ساختمانی هستم.\nهر سوالی درباره مصالح ساختمانی دارید بپرسید — انتخاب سیمان، محاسبه مقدار، تفاوت انواع گچ و...",
    },
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const send = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput("");
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setBusy(true);
    try {
      const reply = await aiApi.chat(next.slice(-10));
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
      setOffline(false);
    } catch (e) {
      if (e instanceof Error && e.message === "AI_OFFLINE") setOffline(true);
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "خدمات هوش مصنوعی در حال اتصال به سرور است — تا چند روز آینده فعال می‌شود. 🚧\nفعلاً می‌توانید سوال‌تان را از پشتیبانی بپرسید.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  // صفحات احراز هویت: پنل چت هوشمند نمایش داده نمی‌شود — adjust-state-during-render (بجای setState همگام در effect)
  const [prevHidden, setPrevHidden] = useState(hidden);
  if (hidden !== prevHidden) {
    setPrevHidden(hidden);
    if (hidden) setOpen(false);
  }

  if (hidden) return null;

  return (
    <>
      {/* chat panel */}
      <div
        className={cn(
          "fixed bottom-24 left-5 z-50 flex w-[92vw] max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl transition-all duration-300",
          open ? "visible h-[520px] max-h-[75dvh] opacity-100" : "invisible h-0 opacity-0",
        )}
      >
        {/* header */}
        <div className="flex items-center gap-3 bg-gradient-to-b from-header-from to-header-to px-5 py-3.5 text-white">
          <span className="flex size-9 items-center justify-center rounded-full bg-white/15 text-lg">🤖</span>
          <div className="flex-1">
            <p className="text-sm font-bold">دستیار هوشمند ساختمان</p>
            <p className="text-[10px] opacity-80">پاسخ فوری به سوالات مصالح و ساخت‌وساز</p>
          </div>
          <button
            onClick={() => setOpen(false)}
            aria-label="بستن چت هوشمند"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/30"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* messages */}
        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-surface-muted p-4">
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                "max-w-[85%] whitespace-pre-line rounded-2xl p-3.5 text-[13px] leading-6",
                m.role === "user"
                  ? "mr-auto bg-brand text-white"
                  : "ml-auto bg-white text-ink shadow-sm",
              )}
            >
              {m.content}
            </div>
          ))}
          {busy && (
            <div className="ml-auto flex w-20 justify-center rounded-2xl bg-white p-3.5 shadow-sm">
              <span className="flex gap-1">
                <span className="size-2 animate-bounce rounded-full bg-brand/50 [animation-delay:0ms]" />
                <span className="size-2 animate-bounce rounded-full bg-brand/50 [animation-delay:150ms]" />
                <span className="size-2 animate-bounce rounded-full bg-brand/50 [animation-delay:300ms]" />
              </span>
            </div>
          )}

          {offline && (
            <div className="rounded-xl bg-warning/10 p-3 text-center text-[11px] leading-5 text-accent-dark">
              سرویس AI به‌زودی راه‌اندازی می‌شود — برای مشاوره تلفنی:{" "}
              <span className="num" dir="ltr">09198808798</span>
            </div>
          )}
        </div>

        {/* suggestions */}
        {messages.length <= 1 && !busy && (
          <div className="flex flex-wrap gap-1.5 border-t border-border-subtle/50 bg-white px-3 pt-2.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="rounded-full bg-field px-3 py-1.5 text-[10px] text-ink-secondary transition-colors hover:bg-surface-lavender hover:text-brand"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* input */}
        <div className="flex items-center gap-2 bg-white p-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="سوال خود را بنویسید..."
            className="h-11 flex-1 rounded-xl bg-field px-4 text-sm outline-none placeholder:text-ink-faint"
          />
          <button
            onClick={() => send()}
            disabled={busy || !input.trim()}
            aria-label="ارسال"
            className="flex size-11 items-center justify-center rounded-xl bg-brand text-white transition-opacity hover:bg-brand-dark disabled:opacity-40"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="-scale-x-100">
              <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
