"use client";

import { useState } from "react";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { cn } from "@/lib/utils";

/**
 * Tickets per Figma «tickets» + «new-ticket» + «view-ticket»:
 * ticket list → new ticket form → conversation view.
 */
interface Ticket {
  id: number;
  subject: string;
  department: string;
  status: "open" | "answered" | "closed";
  date: string;
  messages: { from: "user" | "support"; text: string; date: string }[];
}

const STATUS_CLS = {
  open: "bg-warning/15 text-accent-dark",
  answered: "bg-brand/10 text-brand",
  closed: "bg-success/10 text-success",
} as const;
const STATUS_LABEL = { open: "در انتظار پاسخ", answered: "پاسخ داده شد", closed: "بسته شده" } as const;

const DEMO: Ticket[] = [
  {
    id: 1042,
    subject: "تاخیر در ارسال سفارش سیمان",
    department: "پشتیبانی سفارشات",
    status: "answered",
    date: "۱۴۰۵/۰۶/۱۰",
    messages: [
      { from: "user", text: "سفارش ۱۰۴۲ دو روز است ارسال نشده. لطفاً بررسی کنید.", date: "۱۴۰۵/۰۶/۰۹" },
      { from: "support", text: "سلام، سفارش شما امروز از انبار بوشهر ارسال می‌شود. کد رهگیری پیامک خواهد شد.", date: "۱۴۰۵/۰۶/۱۰" },
    ],
  },
];

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>(DEMO);
  const [view, setView] = useState<Ticket | null>(null);
  const [creating, setCreating] = useState(false);

  const [subject, setSubject] = useState("");
  const [department, setDepartment] = useState("پشتیبانی سفارشات");
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");

  const create = () => {
    if (!subject.trim() || !text.trim()) return;
    setTickets((t) => [
      {
        id: Math.floor(Math.random() * 9000) + 1000,
        subject,
        department,
        status: "open",
        date: "۱۴۰۵/۰۶/۱۶",
        messages: [{ from: "user", text, date: "۱۴۰۵/۰۶/۱۶" }],
      },
      ...t,
    ]);
    setSubject("");
    setText("");
    setCreating(false);
  };

  const sendReply = () => {
    if (!view || !reply.trim()) return;
    const updated = {
      ...view,
      status: "open" as const,
      messages: [...view.messages, { from: "user" as const, text: reply, date: "۱۴۰۵/۰۶/۱۶" }],
    };
    setTickets((t) => t.map((x) => (x.id === updated.id ? updated : x)));
    setView(updated);
    setReply("");
  };

  return (
    <AccountShell>
      {/* ══ conversation view ══ */}
      {view ? (
        <>
          <div className="mb-4 flex items-center justify-between">
            <button onClick={() => setView(null)} className="text-sm font-bold text-brand">
              → بازگشت به تیکت‌ها
            </button>
            <h1 className="text-lg font-bold text-ink-secondary">تیکت #{view.id}</h1>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="mb-4 border-b border-border-subtle/60 pb-3 text-sm">
              <p className="font-bold text-ink">{view.subject}</p>
              <p className="mt-1 text-xs text-ink-muted">
                {view.department} — <span className="num">{view.date}</span>
              </p>
            </div>

            <div className="space-y-3">
              {view.messages.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "max-w-[85%] rounded-2xl p-4 text-sm leading-6",
                    m.from === "user"
                      ? "mr-auto bg-brand/10 text-ink"
                      : "ml-auto bg-surface-muted text-ink-secondary",
                  )}
                >
                  <p className="mb-1 text-[11px] font-bold opacity-70">
                    {m.from === "user" ? "شما" : "پشتیبانی"} — <span className="num">{m.date}</span>
                  </p>
                  {m.text}
                </div>
              ))}
            </div>

            {view.status !== "closed" && (
              <div className="mt-5 flex gap-2">
                <input
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="پاسخ خود را بنویسید..."
                  className="h-12 flex-1 rounded-xl bg-field px-4 text-sm outline-none"
                />
                <button
                  onClick={sendReply}
                  className="h-12 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-dark"
                >
                  ارسال
                </button>
              </div>
            )}
          </div>
        </>
      ) : creating ? (
        /* ══ new ticket ══ */
        <>
          <div className="mb-4 flex items-center justify-between">
            <button onClick={() => setCreating(false)} className="text-sm font-bold text-brand">
              → بازگشت به تیکت‌ها
            </button>
            <h1 className="text-lg font-bold text-ink-secondary">تیکت جدید</h1>
          </div>

          <div className="max-w-lg space-y-3 rounded-2xl bg-white p-6 shadow-sm">
            <Field label="موضوع" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">بخش :</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none"
              >
                <option>پشتیبانی سفارشات</option>
                <option>مالی و کیف پول</option>
                <option>فنی</option>
                <option>فروش عمده</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">متن تیکت :</label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={5}
                className="w-full rounded-2xl bg-field p-4 text-sm leading-6 text-ink outline-none"
              />
            </div>
            <PrimaryButton onClick={create} className="h-12 w-full">
              ارسال تیکت
            </PrimaryButton>
          </div>
        </>
      ) : (
        /* ══ ticket list ══ */
        <>
          <div className="mb-4 flex items-center justify-between">
            <button
              onClick={() => setCreating(true)}
              className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
            >
              + تیکت جدید
            </button>
            <h1 className="text-xl font-bold text-ink-secondary">تیکت‌های پشتیبانی</h1>
          </div>

          <div className="space-y-3">
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => setView(t)}
                className="flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 text-right shadow-[0_2px_10px_rgba(48,48,66,0.05)] transition-shadow hover:shadow-md"
              >
                <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_CLS[t.status])}>
                  {STATUS_LABEL[t.status]}
                </span>
                <div className="flex items-center gap-5 text-sm">
                  <span className="num text-ink-muted">#{t.id}</span>
                  <span className="num text-ink-secondary">{t.date}</span>
                  <span className="text-ink-muted">{t.department}</span>
                  <span className="font-bold text-ink">{t.subject}</span>
                </div>
              </button>
            ))}
            {tickets.length === 0 && (
              <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
                تیکتی ثبت نشده است
              </div>
            )}
          </div>
        </>
      )}
    </AccountShell>
  );
}
