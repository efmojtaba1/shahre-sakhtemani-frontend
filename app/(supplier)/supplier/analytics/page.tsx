"use client";

import { useQuery } from "@tanstack/react-query";
import { PanelShell, PanelCard, StatCard } from "@/components/panel/PanelKit";
import { supplierApi } from "@/lib/api/supplier";

const NAV = [
  { href: "/supplier", label: "داشبورد", icon: "🏠" },
  { href: "/supplier/products", label: "محصولات", icon: "🧱" },
  { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
  { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
  { href: "/supplier/analytics", label: "تحلیل فروش", icon: "📈" },
  { href: "/supplier/location", label: "موقعیت ارسال", icon: "📍" },
  { href: "/supplier/settings", label: "تنظیمات", icon: "⚙️" },
  { href: "/supplier/tickets", label: "تیکت‌ها", icon: "💬" },
];

interface Summary {
  wallet?: { withdrawable?: number; pending_escrow?: number };
  stats?: { total_sales?: number; pending_shipments?: number; settled_orders_count?: number };
}

const num = (n: number) => n.toLocaleString("en-US");

/** تحلیل فروش تأمین‌کننده — /supplier/analytics/summary + /chart */
export default function SupplierAnalyticsPage() {
  const { data: summaryRes, isLoading } = useQuery({
    queryKey: ["supplier-analytics-summary"],
    queryFn: () => supplierApi.analytics.summary(),
  });
  const { data: chartRes } = useQuery({
    queryKey: ["supplier-analytics-chart"],
    queryFn: () => supplierApi.analytics.chart(),
  });

  const summary = (summaryRes?.data ?? {}) as Summary;
  const chart = ((chartRes?.data ?? []) as { month: string; net_income: number | string }[]).map(
    (r) => ({ month: r.month, income: Number(r.net_income ?? 0) })
  );
  const max = Math.max(...chart.map((r) => r.income), 1);

  return (
    <PanelShell title="تحلیل فروش" homeHref="/supplier" nav={NAV}>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="فروش کل (تومان)" value={num(Number(summary.stats?.total_sales ?? 0))} icon="💳" />
        <StatCard label="مرسولات در انتظار" value={String(summary.stats?.pending_shipments ?? 0)} icon="📦" />
        <StatCard label="سفارش‌های تسویه‌شده" value={String(summary.stats?.settled_orders_count ?? 0)} icon="✅" />
        <StatCard label="قابل برداشت (تومان)" value={num(Number(summary.wallet?.withdrawable ?? 0))} icon="⏳" />
      </div>

      <PanelCard title="درآمد خالص ۱۲ ماه اخیر">
        {isLoading ? (
          <div className="h-24 animate-pulse rounded-xl bg-surface-lavender/50" />
        ) : chart.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-muted">داده‌ای برای نمایش نیست</p>
        ) : (
          <div className="space-y-3">
            {chart.map((r) => (
              <div key={r.month} className="flex items-center gap-3">
                <span className="num w-20 shrink-0 text-xs text-ink-muted">{r.month}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-brand"
                    style={{ width: `${Math.max(4, (r.income / max) * 100)}%` }}
                  />
                </div>
                <span className="num w-24 shrink-0 text-left text-xs font-bold text-ink">
                  {num(r.income)}
                </span>
              </div>
            ))}
          </div>
        )}
      </PanelCard>
    </PanelShell>
  );
}
