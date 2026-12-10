"use client";

import { useQuery } from "@tanstack/react-query";
import { MonthlySalesChart, type MonthlySalesPoint } from "@/components/molecules/dashboard/MonthlySalesChart";
import { RankedBars, type RankedBarItem } from "@/components/molecules/dashboard/RankedBars";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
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
  gross_sales: number | string;
  net_admin_profit: number | string;
}

async function fetchAnalyticsSummary(): Promise<AnalyticsSummary> {
  const res = await queryFetch<{ data?: AnalyticsSummary }>("/backend/admin/analytics/summary");
  return res?.data ?? {};
}

interface ReceivablesMeta {
  total?: number;
  total_remaining?: number;
  total_overdue?: number;
}

async function fetchReceivablesMeta(): Promise<ReceivablesMeta> {
  const res = await queryFetch<{ meta?: ReceivablesMeta }>("/backend/admin/analytics/receivables");
  return res?.meta ?? {};
}

async function fetchAnalyticsMonthly(): Promise<MonthlyRow[]> {
  const res = await queryFetch<{ data?: MonthlyRow[] }>("/backend/admin/analytics/monthly");
  return Array.isArray(res?.data) ? res.data : [];
}

function monthLabel(month: string) {
  const date = new Date(`${month}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) return month;
  try {
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "short", year: "2-digit" }).format(date);
  } catch {
    return month;
  }
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border border-gray-100/80 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-zinc-800">
      <span className="text-xs font-dana text-ink-muted dark:text-gray-400">{label}</span>
      <span className="text-lg font-dana-demibold text-ink dark:text-white">{value}</span>
    </div>
  );
}

function SectionCard({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-4 rounded-2xl border border-gray-100/80 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-zinc-800 ${className}`}>
      <h2 className="text-sm font-dana-demibold text-ink dark:text-white">{title}</h2>
      {children}
    </section>
  );
}

function LoadingBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-gray-100 dark:bg-zinc-700 ${className}`} />;
}

export function AdminAnalyticsPanel() {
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
  const receivables = useQuery({
    queryKey: [...queryKeys.admin.analytics(), "receivables"],
    queryFn: fetchReceivablesMeta,
    retry: false,
  });

  const s = summary.data ?? {};
  const recv = receivables.data ?? {};
  const months = monthly.data ?? [];
  const count = (value?: number) => (value === undefined ? "—" : value.toLocaleString("fa-IR"));
  const money = (value?: number) => (value === undefined ? "—" : formatMoney(value));

  const points: MonthlySalesPoint[] = months.map((row) => ({
    key: row.month,
    label: monthLabel(row.month),
    gross: Number(row.gross_sales) || 0,
    profit: Number(row.net_admin_profit) || 0,
  }));

  const rankedItems: RankedBarItem[] = [
    { key: "escrow", label: "وجوه در گردش", value: Number(s.escrow_balance) || 0 },
    { key: "withdrawable", label: "موجودی قابل برداشت", value: Number(s.total_withdrawable) || 0 },
    { key: "payouts", label: "پرداخت‌شده", value: Number(s.total_payouts) || 0 },
    { key: "profit", label: "سود پلتفرم", value: Number(s.total_admin_profit) || 0 },
  ];

  const sales = [
    { label: "فروش کل", value: money(s.total_sales) },
    { label: "سفارش‌ها", value: count(s.total_orders) },
    { label: "کاربران", value: count(s.total_users) },
    { label: "محصولات", value: count(s.total_products) },
  ];

  const finance = [
    { label: "سود پلتفرم", value: money(s.total_admin_profit) },
    { label: "وجوه در گردش", value: money(s.escrow_balance) },
    { label: "موجودی قابل برداشت", value: money(s.total_withdrawable) },
    { label: "پرداخت‌شده", value: money(s.total_payouts) },
    { label: "درخواست برداشت در انتظار", value: count(s.pending_requests) },
    { label: "مطالبات", value: money(recv.total_remaining) },
    { label: "مطالبات معوق", value: money(recv.total_overdue) },
  ];

  const grossLabel = "فروش ناخالص";
  const profitLabel = "سود پلتفرم";
  const isLoading = summary.isLoading || monthly.isLoading;

  return (
    <div className={`admin-analytics-viz ${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="text-lg font-dana-demibold text-ink dark:text-white">تحلیل‌ها</h1>
        <span className="text-xs font-dana text-ink-muted dark:text-gray-400">آمار کل پلتفرم</span>
      </div>

      <AdminListWithScrollbarRail snapOnMobile contentKey={`analytics-${points.length}-${isLoading ? 1 : 0}`}>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {sales.map((tile) => (
              <MetricTile key={tile.label} label={tile.label} value={tile.value} />
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {finance.map((tile) => (
              <MetricTile key={tile.label} label={tile.label} value={tile.value} />
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <SectionCard title="فروش و سود ماهانه" className="lg:col-span-2">
              {monthly.isLoading ? (
                <LoadingBlock className="h-64" />
              ) : monthly.isError ? (
                <div className="flex h-64 flex-col items-center justify-center gap-2">
                  <p className="text-sm font-dana text-red-500">خطا در دریافت اطلاعات</p>
                  <button
                    type="button"
                    onClick={() => monthly.refetch()}
                    className="text-sm font-dana text-brand dark:text-orange-300 hover:underline"
                  >
                    تلاش دوباره
                  </button>
                </div>
              ) : points.length === 0 ? (
                <div className="flex h-64 items-center justify-center">
                  <p className="text-sm font-dana text-ink-muted">داده‌ای برای نمایش نیست</p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-dana text-ink-secondary">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: "var(--viz-series-1)" }} />
                      {grossLabel}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-0.5 w-4 rounded" style={{ background: "var(--viz-series-2)" }} />
                      {profitLabel}
                    </span>
                  </div>
                  <MonthlySalesChart
                    points={points}
                    formatValue={(value) => formatMoney(value)}
                    formatAxis={(value) => new Intl.NumberFormat("fa-IR", { notation: "compact" }).format(value)}
                    grossLabel={grossLabel}
                    profitLabel={profitLabel}
                  />
                  <details className="text-xs font-dana">
                    <summary className="cursor-pointer text-brand dark:text-orange-300">نمایش جدول داده‌ها</summary>
                    <div className="mt-3 overflow-x-auto">
                      <table className="w-full text-right">
                        <thead className="text-ink-muted">
                          <tr>
                            <th className="px-2 py-1.5 font-normal">ماه</th>
                            <th className="px-2 py-1.5 font-normal">{grossLabel}</th>
                            <th className="px-2 py-1.5 font-normal">{profitLabel}</th>
                          </tr>
                        </thead>
                        <tbody className="text-ink dark:text-white">
                          {points.map((p) => (
                            <tr key={p.key} className="border-t border-gray-100 dark:border-white/5">
                              <td className="px-2 py-1.5">{p.label}</td>
                              <td className="px-2 py-1.5 tabular-nums">{formatMoney(p.gross)}</td>
                              <td className="px-2 py-1.5 tabular-nums">{formatMoney(p.profit)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </>
              )}
            </SectionCard>

            <SectionCard title="مقایسه وجوه پلتفرم">
              {summary.isLoading ? (
                <LoadingBlock className="h-64" />
              ) : summary.isError ? (
                <div className="flex h-64 flex-col items-center justify-center gap-2">
                  <p className="text-sm font-dana text-red-500">خطا در دریافت اطلاعات</p>
                  <button
                    type="button"
                    onClick={() => summary.refetch()}
                    className="text-sm font-dana text-brand dark:text-orange-300 hover:underline"
                  >
                    تلاش دوباره
                  </button>
                </div>
              ) : (
                <RankedBars items={rankedItems} formatValue={(value) => formatMoney(value)} />
              )}
            </SectionCard>
          </div>
        </div>
      </AdminListWithScrollbarRail>
    </div>
  );
}
