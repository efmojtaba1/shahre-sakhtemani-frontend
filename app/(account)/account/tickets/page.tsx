"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userExtrasApi } from "@/lib/api/user-extras";
import { AccountShell } from "@/features/account/AccountShell";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";
import { cn } from "@/lib/utils";
import { FORM_CARD } from "@/components/ui/Form";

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


export default function TicketsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["tickets"],
    queryFn: () => userExtrasApi.tickets.list(),
  });
  const tickets: Ticket[] = Array.isArray(data?.data) ? (data.data as Ticket[]) : [];
  const [view, setView] = useState<Ticket | null>(null);
  const [creating, setCreating] = useState(false);

  const [subject, setSubject] = useState("");
  const [department, setDepartment] = useState("پشتیبانی سفارشات");
  const [text, setText] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("subject", subject);
      fd.append("department", department);
      fd.append("message", text);
      if (attachment) fd.append("attachment", attachment);
      return userExtrasApi.tickets.create(fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tickets"] });
      setSubject(""); setText(""); setAttachment(null);
      setCreating(false);
    },
    onError: () => setErr("ثبت تیکت ناموفق بود — فیلدها را چک کنید (موضوع ≥۵ حرف، متن ≥۱۰ حرف)"),
  });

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

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800">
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
              <p className="mt-5 rounded-xl bg-surface-muted px-4 py-3 text-xs leading-6 text-ink-muted">
                💬 پاسخ کارشناس از طریق همین صفحه و پیامک به شما اطلاع داده می‌شود. برای پیگیری می‌توانید تیکت جدید ثبت کنید یا با پشتیبانی تماس بگیرید.
              </p>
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

          <div className="max-w-lg space-y-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800">
            <Field label="موضوع" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">بخش :</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-12 w-full rounded-2xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm text-ink outline-none"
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
                className="w-full rounded-2xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 p-4 text-sm leading-6 text-ink outline-none"
              />
            </div>
            {err && <p className="text-sm text-danger">{err}</p>}
          <PrimaryButton onClick={() => create.mutate()} disabled={create.isPending} className="h-12 w-full">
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
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-16 animate-pulse rounded-xl bg-surface-lavender/50" />
                ))}
              </div>
            ) : tickets.length === 0 ? (
              <p className="py-10 text-center text-sm text-ink-muted">تیکتی ثبت نکرده‌اید</p>
            ) : tickets.map((t) => (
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
              <div className="rounded-2xl border border-gray-100 bg-white p-10 text-center text-sm text-ink-muted shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800">
                تیکتی ثبت نشده است
              </div>
            )}
          </div>
        </>
      )}
    </AccountShell>
  );
}
