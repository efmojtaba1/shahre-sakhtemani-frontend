"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, StatusBadge } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi, type SupplierTicket } from "@/lib/api/supplier";

/** Supplier — تیکت‌های پشتیبانی: لیست گفتگوها + پاسخ. */

const STATUS_MAP: Record<
  string,
  { label: string; tone: "success" | "warning" | "danger" | "info" | "neutral" }
> = {
  pending: { label: "در انتظار پاسخ", tone: "warning" },
  answered: { label: "پاسخ داده شده", tone: "info" },
  customer_replied: { label: "پاسخ جدید مشتری", tone: "danger" },
  on_hold: { label: "در حال بررسی", tone: "neutral" },
  closed: { label: "بسته شده", tone: "neutral" },
};

const NAV = [
  { href: "/supplier", label: "داشبورد", icon: "🏠" },
  { href: "/supplier/products", label: "محصولات", icon: "🧱" },
  { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
  { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
  { href: "/supplier/tickets", label: "تیکت‌ها", icon: "💬" },
];

function TicketCard({ ticket }: { ticket: SupplierTicket }) {
  const qc = useQueryClient();
  const [reply, setReply] = useState("");
  const send = useMutation({
    mutationFn: () => supplierApi.tickets.reply(ticket.uuid, reply.trim()),
    onSuccess: () => {
      setReply("");
      qc.invalidateQueries({ queryKey: ["supplier-tickets"] });
    },
  });

  const st = STATUS_MAP[String(ticket.status ?? "")] ?? {
    label: String(ticket.status ?? "—"),
    tone: "neutral" as const,
  };

  return (
    <div className="rounded-2xl border border-border-subtle/60 p-4">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-ink">{ticket.subject ?? "بدون موضوع"}</p>
        <StatusBadge status={st.label} tone={st.tone} />
      </div>
      <p className="mb-3 text-[11px] text-ink-muted">
        {ticket.order?.order_number && (
          <span className="num me-3">سفارش {ticket.order.order_number}</span>
        )}
        <span className="num">
          {ticket.created_at ? new Date(ticket.created_at).toLocaleString("fa-IR") : ""}
        </span>
      </p>

      <div className="space-y-2">
        {(ticket.messages ?? []).length === 0 ? (
          <p className="text-xs text-ink-faint">پیامی ثبت نشده</p>
        ) : (
          ticket.messages!.map((m) => (
            <div key={m.id} className="rounded-xl bg-surface-muted p-3">
              <div className="mb-1 flex items-center justify-between text-[11px] text-ink-muted">
                <span>
                  {m.user?.display_name ??
                    [m.user?.first_name, m.user?.last_name].filter(Boolean).join(" ") ??
                    "کاربر"}
                </span>
                <span className="num">
                  {m.created_at ? new Date(m.created_at).toLocaleString("fa-IR") : ""}
                </span>
              </div>
              <p className="whitespace-pre-line text-sm leading-6 text-ink-secondary">
                {m.content}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <input
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder="پاسخ شما…"
          className="h-10 flex-1 rounded-xl bg-field px-3 text-sm outline-none"
        />
        <button
          onClick={() => send.mutate()}
          disabled={send.isPending || reply.trim().length < 2}
          className="h-10 rounded-xl bg-brand px-5 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {send.isPending ? "…" : "ارسال"}
        </button>
      </div>
      {send.isSuccess && <p className="mt-2 text-xs text-success">پاسخ ثبت شد</p>}
      {send.isError && <p className="mt-2 text-xs text-danger">ارسال نشد — دوباره تلاش کنید</p>}
    </div>
  );
}

export default function SupplierTicketsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-tickets"],
    queryFn: () => supplierApi.tickets.list(),
  });

  const rows = Array.isArray(data?.data?.data) ? data!.data!.data : [];

  return (
    <PanelShell title="تیکت‌های پشتیبانی" homeHref="/supplier" nav={NAV}>
      <PanelCard title={`${rows.length} تیکت`}>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت داده" />
        ) : rows.length === 0 ? (
          <EmptyState icon="💬" title="تیکتی ثبت نشده" description="تیکت‌های سفارش‌ها اینجا نمایش داده می‌شوند" />
        ) : (
          <div className="space-y-3">
            {rows.map((t) => (
              <TicketCard key={t.id} ticket={t} />
            ))}
          </div>
        )}
      </PanelCard>
    </PanelShell>
  );
}
