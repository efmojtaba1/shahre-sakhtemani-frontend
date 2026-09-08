"use client";

import { useState } from "react";
import { useCartStore } from "@/stores/cart";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

/**
 * card-detail per Figma mobile cart: gradient navy header with عمده/خورده tabs,
 * supplier profile row, item cards with trash + qty stepper, discount input,
 * primary اتمال کد تخفیف + full-width اقدام به پرداخت, then سفارش جدول.
 */
const suppliers = [
  {
    id: 1,
    name: "سید خریــد",
    items: [
      { id: 11, title: "سیمان پورتلند تیپ ۲ تهران", price: 125_000, qty: 100, unit: "کیسه", image: "/images/cement/tehran.jpg" },
    ],
  },
  {
    id: 2,
    name: "فسیــد پیشتــاز",
    items: [
      { id: 22, title: "سیمان پورتلند تیپ ۲ فیروزکوه", price: 125_000, qty: 100, unit: "کیسه", image: "/images/cement/firouzkooh.jpg" },
    ],
  },
];

export function MobileCart() {
  const { open } = useCartStore();
  const [tab, setTab] = useState<"wholesale" | "retail">("wholesale");

  return (
    <div className="min-h-dvh bg-surface-muted pb-24">
      {/* gradient navy header */}
      <header className="bg-gradient-to-b from-header-from to-header-to px-5 pb-5 pt-4 text-white">
        <div className="mb-4 flex items-center justify-between">
          <button className="flex items-center gap-2 text-sm">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.5 2.6 4 5.6 4 9s-1.5 6.4-4 9c-2.5-2.6-4-5.6-4-9s1.5-6.4 4-9z" />
            </svg>
            فارسی
          </button>
          <span className="font-display text-2xl">شهر ساختمانی</span>
        </div>

        {/* search + tabs row */}
        <div className="flex items-center gap-3">
          <div className="flex rounded-full bg-white/95 p-1">
            {(["wholesale", "retail"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-bold transition-colors",
                  tab === t ? "bg-header-from text-white" : "text-header-from",
                )}
              >
                {t === "wholesale" ? "عمده" : "خورده"}
              </button>
            ))}
          </div>
          <div className="flex h-11 flex-1 items-center rounded-full bg-white/95 px-4">
            <span className="flex-1 text-sm text-ink-faint">جست و جوی محصولات عمده...</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" className="text-header-from">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
          </div>
        </div>
      </header>

      {/* supplier + items */}
      <div className="space-y-5 px-4 pt-6">
        {suppliers.map((sup) => (
          <section key={sup.id} className="rounded-3xl bg-white p-4 shadow-[0_2px_10px_rgba(48,48,66,0.06)]">
            {/* supplier row */}
            <div className="mb-4 flex items-center gap-3 border-b border-border-subtle pb-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-field text-ink-faint">
                <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="8.5" r="4" />
                  <path d="M4 20c.8-4 4-6 8-6s7.2 2 8 6H4z" />
                </svg>
              </div>
              <h3 className="flex-1 text-xl font-bold text-ink-secondary">{sup.name}</h3>
            </div>

            {/* items */}
            <div className="space-y-4">
              {sup.items.map((it) => (
                <div key={it.id} className="flex gap-3 rounded-2xl bg-surface-muted/60 p-3">
                  <button aria-label="حذف" className="self-start p-1 text-ink-secondary">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M4 7h16M9 7V5h6v2m-8 0l1 13h8l1-13" />
                    </svg>
                  </button>

                  <div className="flex-1 text-right">
                    <p className="mb-1 text-base font-bold text-ink-secondary">{it.title}</p>
                    <p className="mb-1 text-sm">
                      <span className="text-ink-muted">قیمت : </span>
                      <span className="num font-bold text-success">{formatPrice(it.price)} تومان</span>
                    </p>
                    <p className="mb-3 text-sm text-ink-secondary">
                      موجودی انبار : <span className="num">{formatPrice(200)}</span> {it.unit}ه
                    </p>

                    {/* qty stepper */}
                    <div className="flex items-center gap-2" dir="ltr">
                      <button className="flex size-10 items-center justify-center rounded-xl bg-field text-xl text-ink-secondary">−</button>
                      <span className="num flex h-10 w-20 items-center justify-center rounded-xl border border-brand/40 bg-white text-lg font-bold">
                        {formatPrice(it.qty)}
                      </span>
                      <button className="flex size-10 items-center justify-center rounded-xl bg-field text-xl text-ink-secondary">+</button>
                    </div>
                    <span className="mt-1 block text-sm text-ink-secondary">تعداد</span>
                  </div>

                  {/* product image */}
                  <div className="w-24 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.image} alt={it.title} className="h-28 w-full rounded-lg object-contain" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        {/* discount + actions */}
        <section className="space-y-4">
          <input
            placeholder="کد تخفیف را وارد کنید"
            className="h-14 w-full rounded-full border border-brand/40 bg-white px-6 text-center text-brand placeholder:text-brand/70 outline-none"
          />
          <button className="h-14 w-full rounded-full bg-brand text-lg font-bold text-white hover:bg-brand-dark">
            اعمال کد تخفیف
          </button>

          <button className="h-14 w-full rounded-full text-lg font-bold text-ink-secondary">جزئیات سفارش</button>

          {/* order summary table */}
          <div className="overflow-hidden rounded-2xl border border-dashed border-brand/40">
            <table className="w-full text-sm">
              <thead className="bg-field text-ink-secondary">
                <tr>
                  <th className="px-3 py-3 font-medium">نام کالا</th>
                  <th className="px-3 py-3 font-medium">فی (تومان)</th>
                  <th className="px-3 py-3 font-medium">تعداد</th>
                  <th className="px-3 py-3 font-medium">جمع (تومان)</th>
                </tr>
              </thead>
              <tbody className="text-ink-secondary">
                {suppliers.flatMap((s) => s.items).map((it) => (
                  <tr key={it.id} className="border-t border-border-subtle/60 bg-white">
                    <td className="px-3 py-3">{it.title}</td>
                    <td className="num px-3 py-3">{formatPrice(it.price)}</td>
                    <td className="num px-3 py-3">{formatPrice(it.qty)}</td>
                    <td className="num px-3 py-3 font-bold">{formatPrice(it.price * it.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
