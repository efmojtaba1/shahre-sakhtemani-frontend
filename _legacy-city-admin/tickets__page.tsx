"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, StatusBadge } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { adminTicketsApi, type AdminTicket } from "@/lib/api/admin";

/**
 * تیکت‌ها — الگوی کافیشاپ AdminTicketsPanel/Detail:
 * لیست + نمایش مکالمه + پاسخ ادمین (POST /admin/tickets/{id}/reply).
 */
export default function AdminTicketsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [viewId, setViewId] = useState<number | null>(null);
  const [reply, setReply] = useState("");
  const [replyErr, setReplyErr] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-tickets", q],
    queryFn: () => adminTicketsApi.list(),
  });

  const detail = useQuery({
    queryKey: ["admin-ticket", viewId],
    queryFn: () => adminTicketsApi.show(viewId!),
    enabled: viewId != null,
  });

  const replyMutation = useMutation({
    mutationFn: () => adminTicketsApi.reply(viewId!, reply.trim()),
    onSuccess: () => {
      setReply("");
      setReplyErr(null);
      qc.invalidateQueries({ queryKey: ["admin-ticket", viewId] });
      qc.invalidateQueries({ queryKey: ["admin-tickets"] });
    },
    onError: () => setReplyErr("ارسال نشد — دوباره تلاش کنید"),
  });

  const rows: AdminTicket[] = Array.isArray(data?.data) ? (data!.data as AdminTicket[]) : [];
  const filtered = rows.filter((t) =>
    !q.trim() ||
    (t.subject ?? "").toLowerCase().includes(q.trim().toLowerCase()) ||
    String(t.user?.name ?? "").toLowerCase().includes(q.trim().toLowerCase()),
  );

  const detailMessages: { sender_role?: string; body?: string; created_at?: string }[] =
    Array.isArray(detail.data?.data) ? detail.data.data : [];
  const detailUser = (detail.data?.user ?? null) as { name?: string; mobile?: string } | null;

  /* ── conversation view ── */
  if (viewId != null) {
    return (
      <PanelShell title="تیکت‌ها">
        <div className="mb-4 flex items-center justify-between">
          <button onClick={() => setViewId(null)} className="text-sm font-bold text-brand">
            → بازگشت به تیکت‌ها
          </button>
          <h1 className="text-lg font-bold text-ink dark:text-white">تیکت #{viewId}</h1>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800">
          {detail.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-surface-lavender/50" />
              ))}
            </div>
          ) : detailMessages.length === 0 ? (
            <EmptyState icon="💬" title="پیامی یافت نشد" />
          ) : (
            <div className="space-y-3">
              {detailMessages.map((m, i) => (
                <div
                  key={i}
                  className={`max-w-[85%] rounded-2xl p-4 text-sm leading-6 ${
                    m.sender_role === "user"
                      ? "ms-auto bg-brand/10 text-ink dark:text-gray-200"
                      : "me-auto bg-surface-muted text-ink-secondary dark:bg-zinc-900 dark:text-gray-300"
                  }`}
                >
                  <p className="mb-1 text-[11px] font-bold opacity-70">
                    {m.sender_role === "user" ? (detailUser?.name ?? "کاربر") : "پشتیبانی"}
                    {m.created_at && (
                      <span className="num"> — {m.created_at.slice(0, 10)}</span>
                    )}
                  </p>
                  {m.body}
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <input
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="پاسخ خود را بنویسید..."
              className="h-12 flex-1 rounded-xl border border-gray-200/80 bg-white/95 px-4 text-sm outline-none transition focus:border-brand/60 dark:border-white/10 dark:bg-zinc-900 dark:text-gray-200"
            />
            <button
              onClick={() => reply.trim() && replyMutation.mutate()}
              disabled={replyMutation.isPending || !reply.trim()}
              className="h-12 rounded-xl bg-brand px-6 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
            >
              {replyMutation.isPending ? "..." : "ارسال پاسخ"}
            </button>
          </div>
          {replyErr && <p className="mt-2 text-sm text-danger">{replyErr}</p>}
        </div>
      </PanelShell>
    );
  }

  /* ── list view ── */
  return (
    <PanelShell title="تیکت‌ها">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">مدیریت تیکت‌ها</h1>
      </div>

      <AdminPanelSearchBar value={q} onChange={setQ} placeholder="جستجوی موضوع یا نام کاربر..." />

      <div className="mt-4 overflow-hidden rounded-2xl border border-gray-100 bg-white transition-colors dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت تیکت‌ها" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="💬" title="تیکتی یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "هنوز تیکتی ثبت نشده"} />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/10">
            {filtered.map((t) => (
              <li key={t.id}>
                <button
                  onClick={() => setViewId(t.id)}
                  className="flex w-full items-center gap-3 px-5 py-4 text-start transition-colors hover:bg-surface-muted/60 dark:hover:bg-zinc-900/60"
                >
                  <span className="num w-10 text-ink-muted">{t.id}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink dark:text-gray-200">
                      {t.subject ?? "—"}
                    </p>
                    <p className="truncate text-xs text-ink-muted">
                      {t.department ?? "—"}
                      {t.user?.name ? ` — ${t.user.name}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={String(t.status ?? "در انتظار پاسخ")} tone="info" />
                  <span className="text-ink-faint">‹</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">{filtered.length} تیکت</p>
    </PanelShell>
  );
}
