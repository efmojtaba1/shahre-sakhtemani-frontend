"use client";

import { useQuery } from "@tanstack/react-query";
import { PanelShell, PanelCard, StatCard } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminExtrasApi } from "@/lib/api/admin";
import { formatPrice } from "@/lib/design-tokens";

/** Admin — تحلیل‌ها (P3): summary + monthly chart bars. */
export default function AdminAnalyticsPage() {
  const summary = useQuery({
    queryKey: ["admin-analytics-summary"],
    queryFn: () => adminExtrasApi.analytics.summary(),
    retry: false,
  });
  const monthly = useQuery({
    queryKey: ["admin-analytics-monthly"],
    queryFn: () => adminExtrasApi.analytics.monthly(),
    retry: false,
  });

  const s = (summary.data?.data ?? {}) as Record<string, number>;
  const months: { month: string; total: number }[] = Array.isArray(monthly.data?.data)
    ? (monthly.data.data as { month: string; total: number }[])
    : [];
  const max = Math.max(1, ...months.map((m) => Number(m.total)));

  return (
    <PanelShell
      title="تحلیل‌ها"
      homeHref="/admin"
      nav={[
        { href: "/admin", label: "داشبورد", icon: "📊" },
        { href: "/admin/products", label: "محصولات", icon: "🧱" },
        { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: "🗂️" },
        { href: "/admin/brands", label: "برندها", icon: "🏷️" },
        { href: "/admin/orders", label: "سفارش‌ها", icon: "📦" },
        { href: "/admin/suppliers", label: "فروشندگان", icon: "🏭" },
        { href: "/admin/inquiries", label: "استعلام‌ها", icon: "📋" },
        { href: "/admin/market-prices", label: "قیمت روز", icon: "💹" },
        { href: "/admin/withdrawals", label: "برداشت‌ها", icon: "💳" },
        { href: "/admin/shipments", label: "مرسولات", icon: "🚚" },
        { href: "/admin/settings", label: "تنظیمات", icon: "⚙️" },
        { href: "/admin/analytics", label: "تحلیل‌ها", icon: "📈" },
      ]}
    >
      {summary.isError ? (
        <EmptyState icon="⚠️" title="خطا در دریافت داده" />
      ) : (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="کل فروش" value={s.total_sales ? formatPrice(Number(s.total_sales)) : "—"} icon="💰" />
          <StatCard label="کل سفارش‌ها" value={s.total_orders ? formatPrice(Number(s.total_orders)) : "—"} icon="📦" />
          <StatCard label="کاربران" value={s.total_users ? formatPrice(Number(s.total_users)) : "—"} icon="👥" />
          <StatCard label="محصولات" value={s.total_products ? formatPrice(Number(s.total_products)) : "—"} icon="🧱" />
        </div>
      )}

      <PanelCard title="فروش ماهانه">
        {monthly.isLoading ? (
          <div className="flex h-48 items-end gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex-1 animate-pulse rounded-t-lg bg-surface-lavender/60" style={{ height: `${30 + i * 10}%` }} />
            ))}
          </div>
        ) : months.length === 0 ? (
          <EmptyState icon="📊" title="داده‌ای برای نمایش نیست" />
        ) : (
          <div className="flex h-48 items-end gap-2" dir="ltr">
            {months.map((m) => (
              <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                <span className="num text-[10px] text-ink-muted">{m.total > 0 ? formatPrice(m.total) : ""}</span>
                <div
                  className="w-full rounded-t-lg bg-brand/70 transition-all hover:bg-brand"
                  style={{ height: `${Math.max(4, (Number(m.total) / max) * 100)}%` }}
                  title={`${m.month}: ${m.total}`}
                />
                <span className="num text-[10px] text-ink-secondary">{m.month}</span>
              </div>
            ))}
          </div>
        )}
      </PanelCard>
    </PanelShell>
  );
}
