"use client";

import { useQuery } from "@tanstack/react-query";
import { useCompare } from "@/hooks/use-compare";
import Link from "next/link";
import { useCartStore } from "@/stores/cart";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { formatPrice } from "@/lib/design-tokens";
import { productsApi, type Product } from "@/lib/api/products";

/** ساختار specs در بک‌اند می‌تواند آرایه کلید/مقدار یا آبجکت باشد */
function specKeysOf(items: Product[]): string[] {
  const specs = items[0]?.specs;
  if (!specs) return [];
  return Array.isArray(specs) ? specs.map((s) => s.key) : Object.keys(specs);
}

function specValue(p: Product, key: string): string {
  const specs = p.specs;
  if (!specs) return "—";
  if (Array.isArray(specs)) return specs.find((s) => s.key === key)?.value ?? "—";
  return (specs as Record<string, string>)[key] ?? "—";
}


export default function ComparePage() {
  const { ids, toggle } = useCompare();
  const { add, open } = useCartStore();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["compare-products", ids],
    queryFn: async () => {
      const results = await Promise.all(
        ids.map((id) => productsApi.single(id).catch(() => null))
      );
      return results
        .map((r) => (r && "data" in r ? r.data : r))
        .filter((p): p is Product => Boolean(p));
    },
    enabled: ids.length > 0,
  });

  const specKeys = specKeysOf(items);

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

        {isLoading ? (
          <div className="rounded-3xl bg-white p-12 text-center text-sm text-ink-muted shadow-sm">
            در حال دریافت اطلاعات محصولات…
          </div>
        ) : items.length === 0 ? (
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
                          onClick={() => toggle(p.id)}
                          aria-label="حذف"
                          className="badge-center mr-auto flex size-7 items-center justify-center rounded-full bg-surface-muted text-xs text-danger"
                        >
                          ✕
                        </button>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.image ?? p.main_image ?? ""} alt={p.main_image_alt ?? p.title} loading="lazy" className="h-28 object-contain" />
                        <p className="text-xs font-bold leading-5 text-ink">{p.title}</p>
                        {Number(p.final_price ?? p.price) === bestPrice && (
                          <span className="badge-center rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-white">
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
                      <span className="text-ink-secondary">{specValue(p, k)}</span>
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
                            add({ productId: p.id, variationId: Number(p.default_variation_id ?? 0) || p.id, slug: p.slug ?? "", title: p.title, price: Number(p.final_price ?? p.price), image: p.image ?? undefined });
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
