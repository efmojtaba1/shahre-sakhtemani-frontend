"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCartStore } from "@/stores/cart";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { formatPrice } from "@/lib/design-tokens";
import type { Product } from "@/lib/api/products";

/**
 * مقایسه محصولات per UX doc line 375 + sivanland —
 * up to 4 products side-by-side: price/specs/stars/actions.
 * Selection: از localStorage (compare store) — کاربر از کارت محصول اضافه می‌کند.
 */
const KEY = "shahre_sk_compare";

export function useCompare() {
  const [ids, setIds] = useState<number[]>([]);

  useEffect(() => {
    try {
      setIds(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
    } catch {
      setIds([]);
    }
  }, []);

  const toggle = (id: number) => {
    setIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id].slice(-4);
      localStorage.setItem(KEY, JSON.stringify(next));
      window.dispatchEvent(new Event("compare-change"));
      return next;
    });
  };

  return { ids, toggle };
}

const DEMO: Product[] = [
  { id: 1, slug: "saveh-t2", title: "سیمان پورتلند تیپ ۲ ساوه", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Saveh-portland-T2.webp", brand: { id: 1, name: "ساوه" }, specs: { عیار: "۳۲۵", وزن: "۵۰kg", نوع: "پاکتی", محل: "خشک" } },
  { id: 2, slug: "tehran-t2", title: "سیمان پورتلند تیپ ۲ تهران", price: 145_000, final_price: 125_000, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Tehran-Portland-Tip2.webp", brand: { id: 2, name: "تهران" }, specs: { عیار: "۴۲۵", وزن: "۵۰kg", نوع: "پاکتی", محل: "مرطوب" } },
  { id: 3, slug: "firouzkooh-t2", title: "سیمان پورتلند تیپ ۲ فیروزکوه", price: 148_000, final_price: 128_000, discount_percent: 12, rating: 5, in_stock: true, image: "/images/cement/FirouzKoh-Portland-Tip2.webp", brand: { id: 3, name: "فیروزکوه" }, specs: { عیار: "۴۲۵", وزن: "۵۰kg", نوع: "پاکتی", محل: "مرطوب" } },
  { id: 4, slug: "abyek-t2", title: "سیمان پورتلند تیپ ۲ آبیک", price: 146_000, final_price: 126_500, discount_percent: 12, rating: 4, in_stock: true, image: "/images/cement/Abyek-Portlamd-Tip2.webp", brand: { id: 4, name: "آبیک" }, specs: { عیار: "۳۲۵", وزن: "۵۰kg", نوع: "پاکتی", محل: "خشک" } },
];

export default function ComparePage() {
  const { ids } = useCompare();
  const { add, open } = useCartStore();
  const items = ids.length ? DEMO.filter((p) => ids.includes(p.id)) : [];
  const specKeys = items.length ? Object.keys(items[0].specs ?? {}) : [];

  const bestPrice = items.length
    ? Math.min(...items.map((p) => Number(p.final_price ?? p.price)))
    : 0;

  return (
    <div className="min-h-dvh bg-surface-muted pb-16">
      <SiteHeader />
      <div className="md:mx-auto md:max-w-[1280px] px-4 py-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-ink-secondary md:text-2xl">مقایسه محصولات</h1>
          <Link href="/products" className="text-sm font-bold text-brand hover:underline">
            + افزودن محصول از لیست محصولات
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-12 text-center shadow-sm">
            <span className="text-5xl">⚖️</span>
            <p className="font-bold text-ink">هنوز محصولی برای مقایسه انتخاب نکرده‌اید</p>
            <p className="max-w-md text-sm leading-6 text-ink-secondary">
              از صفحه محصولات یا کارت‌های فروشگاه، دکمه «مقایسه» را بزنید تا حداکثر ۴ کالا
              را کنار هم بسنجید — قیمت، عیار، وزن و برند.
            </p>
            <Link href="/products" className="rounded-xl bg-brand px-8 py-3 text-sm font-bold text-white hover:bg-brand-dark">
              رفتن به محصولات
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl bg-white shadow-[0_2px_10px_rgba(48,48,66,0.05)]">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr>
                  {items.map((p) => (
                    <td key={p.id} className="border-b border-border-subtle/60 p-4 align-top">
                      <div className="flex flex-col items-center gap-2 text-center">
                        <button
                          onClick={() => {
                            const next = ids.filter((x) => x !== p.id);
                            localStorage.setItem(KEY, JSON.stringify(next));
                            window.dispatchEvent(new Event("compare-change"));
                            location.reload();
                          }}
                          aria-label="حذف"
                          className="mr-auto flex size-7 items-center justify-center rounded-full bg-surface-muted text-xs text-danger"
                        >
                          ✕
                        </button>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image ?? ""} alt={p.title} className="h-28 object-contain" />
                        <p className="text-xs font-bold leading-5 text-ink">{p.title}</p>
                        {Number(p.final_price ?? p.price) === bestPrice && (
                          <span className="rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-white">
                            ارزان‌ترین
                          </span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm">
                <tr className="border-b border-border-subtle/40">
                  <TableCell label="قیمت" items={items} render={(p) => (
                    <span className="num font-bold text-ink">{formatPrice(Number(p.final_price ?? p.price))}</span>
                  )} />
                </tr>
                <tr className="border-b border-border-subtle/40">
                  <TableCell label="تخفیف" items={items} render={(p) => (
                    <span className="num text-success">{p.discount_percent ?? 0}٪</span>
                  )} />
                </tr>
                <tr className="border-b border-border-subtle/40">
                  <TableCell label="امتیاز" items={items} render={(p) => (
                    <span className="num text-accent-dark">{"★".repeat(p.rating ?? 0)}</span>
                  )} />
                </tr>
                {specKeys.map((k) => (
                  <tr key={k} className="border-b border-border-subtle/40">
                    <TableCell label={k} items={items} render={(p) => (
                      <span className="text-ink-secondary">{(p.specs as Record<string, string>)?.[k] ?? "—"}</span>
                    )} />
                  </tr>
                ))}
                <tr>
                  <td colSpan={items.length} className="p-4">
                    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                      {items.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => {
                            add({ productId: p.id, slug: p.slug ?? "", title: p.title, price: Number(p.final_price ?? p.price), image: p.image ?? undefined });
                            open();
                          }}
                          className="h-11 rounded-xl bg-brand text-xs font-bold text-white hover:bg-brand-dark"
                        >
                          افزودن به سبد
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function TableCell<T extends Product>({
  label,
  items,
  render,
}: {
  label: string;
  items: T[];
  render: (p: T) => React.ReactNode;
}) {
  return (
    <>
      {items.map((p) => (
        <td key={p.id} className="p-4 text-center">
          <span className="mb-1 block text-[10px] text-ink-faint md:hidden">{label}</span>
          {render(p)}
        </td>
      ))}
    </>
  );
}
