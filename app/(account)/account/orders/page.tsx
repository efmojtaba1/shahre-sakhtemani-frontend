"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { userApi } from "@/lib/api/orders";
import { formatPrice } from "@/lib/design-tokens";
import { AccountShell } from "@/features/account/AccountShell";
import { cn } from "@/lib/utils";

/**
 * Orders per Figma «orders» + «Buy-orders»: tabs (همه/در انتظار پرداخت/در حال پردازش/تحویل شده/لغو شده)
 * + order rows with status chips and detail link.
 */
interface Order {
  id: number;
  status: "pending" | "processing" | "delivered" | "canceled";
  total: number;
  date: string;
  items_count: number;
}

const TABS = [
  { key: "all", label: "همه" },
  { key: "pending", label: "در انتظار پرداخت" },
  { key: "processing", label: "در حال پردازش" },
  { key: "delivered", label: "تحویل شده" },
  { key: "canceled", label: "لغو شده" },
] as const;

const STATUS: Record<Order["status"], { label: string; cls: string }> = {
  pending: { label: "در انتظار پرداخت", cls: "bg-warning/15 text-accent-dark" },
  processing: { label: "در حال پردازش", cls: "bg-brand/10 text-brand" },
  delivered: { label: "تحویل شده", cls: "bg-success/10 text-success" },
  canceled: { label: "لغو شده", cls: "bg-danger/10 text-danger" },
};

export default function OrdersPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");

  const { data, isLoading } = useQuery<{ data: Order[] } | Order[]>({
    queryKey: ["orders"],
    queryFn: () => userApi.orders(),
    retry: false,
  });

  const raw = Array.isArray(data) ? data : (data?.data ?? []);
  const orders = raw.filter((o) => tab === "all" || o.status === (o as { status?: string }).status);

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">سفارش‌های من</h1>

      {/* tabs */}
      <div className="mb-4 flex gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-colors",
              tab === t.key
                ? "bg-brand text-white"
                : "bg-white text-ink-secondary shadow-sm hover:bg-surface-lavender/40",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* orders list */}
      {isLoading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
          در حال بارگذاری...
        </div>
      ) : orders.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-10 text-center shadow-sm">
          <span className="text-5xl">📦</span>
          <p className="text-sm text-ink-secondary">هنوز سفارشی ثبت نکرده‌اید</p>
          <Link
            href="/products"
            className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-dark"
          >
            شروع خرید
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.05)]"
            >
              <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS[o.status].cls)}>
                {STATUS[o.status].label}
              </span>
              <div className="flex items-center gap-6 text-sm text-ink-secondary">
                <span>
                  مبلغ: <span className="num font-bold text-ink">{formatPrice(o.total)}</span> تومان
                </span>
                <span className="num">{o.date}</span>
                <span>
                  <span className="num">{o.items_count}</span> قلم کالا
                </span>
                <span className="num text-ink-muted">#{o.id}</span>
              </div>
              <Link
                href={`/account/orders/${o.id}`}
                className="text-xs font-bold text-brand hover:underline"
              >
                جزئیات سفارش ←
              </Link>
            </div>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
