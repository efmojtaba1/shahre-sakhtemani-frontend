"use client";

import { useEffect, useState } from "react";
import { formatPrice, formatJalali } from "@/lib/design-tokens";

/**
 * Price ticker per UX doc «قیمت روز سیمان (بالاترین – پایین ترین – میانگین)»:
 * live commodities-board style strip under the hero — our avg + X% as our price.
 * Data: backend GET /shop/market-prices (قیمت‌های روز از پنل ادمین / sync بورس کالا).
 * NEVER renders demo prices — a stale made-up table on a live site is worse than
 * the «به‌زودی» placeholder; demo values live only in the BE seeder (seed:market-prices).
 * Refreshes every 5 min while the page is open (live strip).
 */
interface PriceRow {
  product: string;
  unit: string;
  low: number;
  high: number;
  avg: number;
  ours?: number;
  trend?: "up" | "down" | "flat";
  date?: string;
}

/** همان پروکسی سِروِر‌ساید all other API calls use (lib/api/client baseURL="/backend"). */
const API = "/backend";
const REFRESH_MS = 5 * 60 * 1000;

export function PriceTicker() {
  const [rows, setRows] = useState<PriceRow[] | null>(null);
  const [date, setDate] = useState<string | null>(null);

  useEffect(() => {
    let dead = false;

    const load = () => {
      fetch(`${API}/shop/market-prices`, { headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => {
          if (dead) return;
          const raw = Array.isArray(d?.data) ? d.data : [];
          if (raw.length === 0) {
            setRows([]);
            return;
          }
          const mapped: PriceRow[] = raw.map((r: Record<string, string | number | null>) => ({
            product: String(r.product),
            unit: String(r.unit ?? ""),
            low: Number(r.low ?? r.avg ?? 0),
            high: Number(r.high ?? r.avg ?? 0),
            avg: Number(r.avg ?? 0),
            ours: Number(r.our_price ?? r.avg ?? 0),
            trend: (r.trend as "up" | "down" | "flat") ?? "flat",
            date: r.price_date ? String(r.price_date) : undefined,
          }));
          setRows(mapped);
          const latest = mapped.map((m) => m.date ?? "").sort().pop();
          setDate(latest && /^\d{4}-\d{2}-\d{2}/.test(latest) ? latest : null);
        })
        .catch(() => {
          if (!dead) setRows((cur) => (cur === null ? [] : cur)); // keep last good data on refresh failure
        });
    };

    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      dead = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <section className="mx-auto max-w-[1440px] px-2 pb-2">
      <div className="overflow-hidden rounded-2xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
        <div className="flex items-center gap-2 border-b border-border-subtle/60 bg-gradient-to-l from-header-from to-brand px-4 py-2.5 text-white">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-accent" />
          </span>
          <h2 className="text-sm font-bold">قیمت روز سیمان و گچ — بر اساس بورس کالا</h2>
          {date && (
            <span className="num mr-auto text-[10px] opacity-80">{formatJalali(date)}</span>
          )}
        </div>

        {rows === null ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-8 animate-pulse rounded-lg bg-surface-muted/70" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-ink-muted">
            قیمت‌های امروز به‌زودی منتشر می‌شود.
          </p>
        ) : (
          <div className="overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <table className="w-full min-w-[640px] text-xs md:text-sm">
              <thead className="bg-surface-muted text-ink-secondary">
                <tr>
                  <th className="px-4 py-2.5 text-right font-medium">محصول</th>
                  <th className="px-4 py-2.5 text-center font-medium">پایین‌ترین</th>
                  <th className="px-4 py-2.5 text-center font-medium">میانگین بازار</th>
                  <th className="px-4 py-2.5 text-center font-medium">بالاترین</th>
                  <th className="px-4 py-2.5 text-center font-medium text-brand">قیمت ما</th>
                  <th className="px-4 py-2.5 text-center font-medium">روند</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.product} className="border-t border-border-subtle/50">
                    <td className="px-4 py-2.5">
                      <span className="font-bold text-ink">{r.product}</span>
                      <span className="mr-2 text-[10px] text-ink-muted">{r.unit}</span>
                    </td>
                    <td className="num px-4 py-2.5 text-center text-ink-secondary">{formatPrice(r.low)}</td>
                    <td className="num px-4 py-2.5 text-center font-bold text-ink">{formatPrice(r.avg)}</td>
                    <td className="num px-4 py-2.5 text-center text-ink-secondary">{formatPrice(r.high)}</td>
                    <td className="num px-4 py-2.5 text-center font-bold text-brand">{formatPrice(r.ours ?? r.avg)}</td>
                    <td className="px-4 py-2.5 text-center">
                      {r.trend === "up" ? (
                        <span className="text-danger">▲</span>
                      ) : r.trend === "down" ? (
                        <span className="text-success">▼</span>
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="border-t border-border-subtle/50 px-4 py-2 text-[10px] leading-4 text-ink-muted">
          قیمت‌ها هر روز بر اساس نرخ بورس کالا و استعلام کارخانه‌ها بروزرسانی می‌شود. قیمت خرید شما پس از
          تایید نهایی سفارش قطعی می‌گردد. میانگین بازار + درصد خدمات = قیمت فروش ما.
        </p>
      </div>
    </section>
  );
}
