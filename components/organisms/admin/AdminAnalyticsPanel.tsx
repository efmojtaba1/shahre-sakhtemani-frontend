"use client";

import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/molecules/dashboard/StatCard";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { queryFetch } from "@/lib/query/fetcher";
import { queryKeys } from "@/lib/query/keys";

interface AnalyticsSummary {
  total_sales?: number;
  total_orders?: number;
  total_users?: number;
  total_products?: number;
  escrow_balance?: number;
  total_admin_profit?: number;
  total_withdrawable?: number;
  total_payouts?: number;
  pending_requests?: number;
}

interface MonthlyRow {
  month: string;
  gross_sales: string;
  net_admin_profit: string;
}

async function fetchAnalyticsSummary(): Promise<AnalyticsSummary> {
  const res = await queryFetch<Record<string, unknown>>(
    "/backend/admin/analytics/summary"
  );
  const payload = res?.data;
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    return payload as AnalyticsSummary;
  }
  return {};
}

async function fetchAnalyticsMonthly(): Promise<MonthlyRow[]> {
  const res = await queryFetch<Record<string, unknown>>(
    "/backend/admin/analytics/monthly"
  );
  const payload = res?.data;
  if (Array.isArray(payload)) return payload as MonthlyRow[];
  if (payload && typeof payload === "object") {
    const inner = (payload as { data?: unknown }).data;
    if (Array.isArray(inner)) return inner as MonthlyRow[];
  }
  return [];
}

/**
 * تحلیل‌ها — خلاصهٔ مالی + نمودار میله‌ای فروش ماهانه.
 */
export function AdminAnalyticsPanel() {
  const { t } = useLocale();
  const { formatMoney } = useCurrency();

  const summary = useQuery({
    queryKey: [...queryKeys.admin.analytics(), "summary"],
    queryFn: fetchAnalyticsSummary,
    retry: false,
  });
  const monthly = useQuery({
    queryKey: [...queryKeys.admin.analytics(), "monthly"],
    queryFn: fetchAnalyticsMonthly,
    retry: false,
  });

  const s = summary.data ?? {};
  const months = monthly.data ?? [];
  const max = Math.max(1, ...months.map((m) => Number(m.gross_sales || 0)));

  const statCards = [
    {
      label: "کل فروش",
      value: s.total_sales ? formatMoney(Number(s.total_sales)) : "—",
      icon: "💰",
    },
    {
      label: "کل سفارش‌ها",
      value: s.total_orders ? formatMoney(Number(s.total_orders)) : "—",
      icon: "📦",
    },
    {
      label: "کاربران",
      value: s.total_users ? formatMoney(Number(s.total_users)) : "—",
      icon: "👥",
    },
    {
      label: "محصولات",
      value: s.total_products ? formatMoney(Number(s.total_products)) : "—",
      icon: "🧱",
    },
  ];

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {statCards.map((c) => (
          <StatCard key={c.label} label={c.label} value={c.value} icon={c.icon} />
        ))}
      </div>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-ink">فروش ماهانه</h2>
        {monthly.isLoading ? (
          <div className="flex h-48 items-end gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 animate-pulse rounded-t-lg bg-surface-lavender/60"
                style={{ height: `${30 + i * 10}%` }}
              />
            ))}
          </div>
        ) : months.length === 0 ? (
          <div className="flex h-48 items-center justify-center">
            <p className="text-sm text-ink-muted">داده‌ای برای نمایش نیست</p>
          </div>
        ) : (
          <div className="flex h-48 items-end gap-2" dir="ltr">
            {months.map((m) => (
              <div
                key={m.month}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <span className="num text-[10px] text-ink-muted">
                  {Number(m.gross_sales) > 0
                    ? formatMoney(Number(m.gross_sales))
                    : ""}
                </span>
                <div
                  className="w-full rounded-t-lg bg-brand/70 transition-all hover:bg-brand"
                  style={{
                    height: `${Math.max(
                      4,
                      (Number(m.gross_sales || 0) / max) * 100
                    )}%`,
                  }}
                  title={`${m.month}: ${m.gross_sales}`}
                />
                <span className="num text-[10px] text-ink-secondary">
                  {m.month}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
