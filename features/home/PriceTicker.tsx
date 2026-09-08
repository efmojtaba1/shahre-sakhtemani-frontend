"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/design-tokens";

/**
 * Price ticker per UX doc «قیمت روز سیمان (بالاترین – پایین ترین – میانگین)»:
 * live commodities-board style strip under the hero — our avg + X% as our price.
 * Data source: بورس کالا via backend (GET /shop/market-prices — pending) → fallback demo.
 */
interface PriceRow {
  product: string;
  unit: string;
  low: number;
  high: number;
  avg: number;
  ours?: number;
  trend?: "up" | "down" | "flat";
}

const DEMO: PriceRow[] = [
  { product: "سیمان پورتلند تیپ ۲", unit: "تومان/کیسه ۵۰kg", low: 118_000, high: 132_000, avg: 125_000, ours: 125_000, trend: "down" },
  { product: "سیمان پورتلند تیپ ۵", unit: "تومان/کیسه ۵۰kg", low: 124_000, high: 139_000, avg: 131_500, ours: 132_000, trend: "up" },
  { product: "سیمان فله", unit: "تومان/تن", low: 2_150_000, high: 2_340_000, avg: 2_250_000, ours: 2_250_000, trend: "flat" },
  { product: "گچ سفید ساختمانی", unit: "تومان/کیسه ۳۰kg", low: 92_000, high: 105_000, avg: 98_500, ours: 99_000, trend: "down" },
];

export function PriceTicker() {
  const [rows, setRows] = useState<PriceRow[]>(DEMO);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
    fetch(`${apiBase}/shop/market-prices`)
      .then((r) => r.json())
      .then((d) => {
        const rows = d?.data ?? [];
        if (Array.isArray(rows) && rows.length > 0) {
          setRows(rows.map((r: Record<string, string | number>) => ({
            product: String(r.product),
            unit: String(r.unit ?? ""),
            low: Number(r.low ?? 0),
            high: Number(r.high ?? 0),
            avg: Number(r.avg ?? 0),
            ours: Number(r.our_price ?? r.avg ?? 0),
            trend: (r.trend as "up" | "down" | "flat") ?? "flat",
          })));
        }
      })
      .catch(() => null); // keep demo data on failure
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
          <span className="num mr-auto text-[10px] opacity-80">۱۴۰۵/۰۶/۱۶</span>
        </div>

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

        <p className="border-t border-border-subtle/50 px-4 py-2 text-[10px] leading-4 text-ink-muted">
          قیمت‌ها هر روز بر اساس نرخ بورس کالا و استعلام کارخانه‌ها بروزرسانی می‌شود. قیمت خرید شما پس از
          تایید نهایی سفارش قطعی می‌گردد. میانگین بازار + درصد خدمات = قیمت فروش ما.
        </p>
      </div>
    </section>
  );
}
