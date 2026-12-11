"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";

interface ContactMsg {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  subject: string;
  message: string;
  reply_message?: string | null;
  replied_at?: string | null;
  status: number;
  created_at?: string;
}

const STATUS: Record<number, { label: string; cls: string }> = {
  0: { label: "در انتظار", cls: "bg-warning/10 text-warning" },
  1: { label: "خوانده شده", cls: "bg-field text-ink-secondary" },
  2: { label: "پاسخ داده شده", cls: "bg-success/10 text-success" },
  3: { label: "بسته شده", cls: "bg-surface-muted text-ink-muted" },
};

const timeOf = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("fa-IR") : "");

/** ادمین — پیام‌های فرم تماس با ما (/admin/contact-messages) */
export function AdminContactMessagesPanel() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<number | null>(null);
  const [reply, setReply] = useState("");

  const { data: list = [], isLoading } = useQuery({
    queryKey: ["admin-contact-messages"],
    queryFn: async () =>
      (await queryFetch<{ data: ContactMsg[] }>("/backend/admin/contact-messages")).data ?? [],
  });

  const { data: detail } = useQuery({
    queryKey: ["admin-contact-message", selected],
    queryFn: () => queryFetch<ContactMsg>(`/backend/admin/contact-messages/${selected}`),
    enabled: selected != null,
  });

  const send = useMutation({
    mutationFn: () =>
      queryFetch(`/backend/admin/contact-messages/${selected}/reply`, {
        method: "POST",
        body: JSON.stringify({ reply_message: reply.trim() }),
      }),
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["admin-contact-message", selected] });
      qc.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    },
  });

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-hidden rounded-2xl border border-border-subtle bg-white p-3 lg:sticky lg:top-4 lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] dark:border-white/10 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">پیام‌های تماس</h1>
          <p className="mt-1 text-xs text-ink-muted">پیام‌های ارسال‌شده از فرم «تماس با ما»ی سایت</p>
        </div>
      </div>
      <div className="flex min-h-[50vh] flex-1 flex-col overflow-hidden rounded-2xl border border-border-subtle lg:min-h-0 lg:flex-row dark:border-white/10">
      {/* messages */}
      <div className="flex w-full shrink-0 flex-col border-b border-border-subtle lg:w-80 lg:border-b-0 lg:border-e dark:border-white/10">
        <div className="border-b border-border-subtle dark:border-white/10 px-4 py-3">
          <h2 className="text-sm font-bold text-ink">پیام‌های تماس</h2>
        </div>
        <div className="max-h-[65vh] flex-1 overflow-y-auto p-2 lg:max-h-none lg:min-h-0">
          {isLoading ? (
            <div className="h-20 animate-pulse rounded-xl bg-surface-lavender/50" />
          ) : list.length === 0 ? (
            <p className="p-4 text-center text-xs text-ink-muted">پیامی وجود ندارد</p>
          ) : (
            list.map((m) => {
              const st = STATUS[m.status] ?? STATUS[0];
              return (
                <button
                  key={m.id}
                  onClick={() => setSelected(m.id)}
                  className={`mb-1 flex w-full flex-col gap-1 rounded-xl px-3 py-2 text-right transition-colors ${
                    selected === m.id ? "bg-field" : "hover:bg-surface-muted"
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-ink">{m.name}</span>
                    <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${st.cls}`}>
                      {st.label}
                    </span>
                  </span>
                  <span className="truncate text-[11px] text-ink-muted">{m.subject}</span>
                  <span className="num text-[10px] text-ink-faint">{timeOf(m.created_at)}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* detail */}
      <div className="flex min-h-[50vh] flex-1 flex-col lg:min-h-0">
        {detail == null ? (
          <p className="py-16 text-center text-xs text-ink-muted">یک پیام را از فهرست انتخاب کنید</p>
        ) : (
          <>
            <div className="border-b border-border-subtle dark:border-white/10 px-4 py-3">
              <h2 className="text-sm font-bold text-ink">{detail.subject}</h2>
              <p className="mt-1 text-[11px] text-ink-muted">
                {detail.name} · <span dir="ltr">{detail.email}</span>
                {detail.phone ? ` · ${detail.phone}` : ""} · {timeOf(detail.created_at)}
              </p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="rounded-2xl bg-surface-muted p-3 text-sm leading-6 text-ink-secondary">
                <p className="whitespace-pre-line">{detail.message}</p>
              </div>
              {detail.reply_message && (
                <div className="rounded-2xl bg-brand/10 p-3 text-sm leading-6 text-ink">
                  <p className="mb-1 text-[10px] font-bold text-brand">پاسخ ادمین</p>
                  <p className="whitespace-pre-line">{detail.reply_message}</p>
                  <span className="num mt-1 block text-[10px] text-ink-faint">{timeOf(detail.replied_at)}</span>
                </div>
              )}
            </div>
            <div className="border-t border-border-subtle dark:border-white/10 p-3">
              <textarea
                rows={3}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="پاسخ به این پیام…"
                className="w-full rounded-xl bg-field p-3 text-sm outline-none placeholder:text-ink-faint"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                {send.isError ? (
                  <span className="text-xs text-danger">پاسخ ثبت نشد</span>
                ) : (
                  <span />
                )}
                <button
                  onClick={() => send.mutate()}
                  disabled={send.isPending || reply.trim().length < 2}
                  className="h-10 rounded-xl bg-brand px-6 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
                >
                  {send.isPending ? "…" : "ثبت پاسخ"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      </div>
    </div>
  );
}
