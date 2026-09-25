"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, getToken } from "@/lib/api/client";
import { productsApi } from "@/lib/api/products";
import { AccountShell } from "@/features/account/AccountShell";
import { ProductCardHome, localFavorites, setLocalFavorite } from "@/features/products/ProductCardHome";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Product } from "@/lib/api/products";

/** Favorites — ترکیب لیست سرور (کاربر لاگین) + لیست محلی (مهمان/localStorage). */
export default function FavoritesPage() {
  const qc = useQueryClient();
  // وقتی کارت محصول در صفحه دیگری قلب می‌خورد → رفرش بی‌درنگ لیست
  useEffect(() => {
    const handler = () => qc.invalidateQueries({ queryKey: ["favorites"] });
    window.addEventListener("city:favorites-changed", handler);
    return () => window.removeEventListener("city:favorites-changed", handler);
  }, [qc]);

  const { data, isLoading } = useQuery<{ data: Product[] }>({
    queryKey: ["favorites"],
    staleTime: 0,
    refetchOnMount: "always", // هر بار ورود به صفحه = واکشی تازه (رفع نمایش کهنه بعد از قلب‌کردن)
    queryFn: async () => {
      const server: Product[] = getToken()
        ? ((await api.get("/user/favorites").then((r) => r.data?.data ?? []).catch(() => [])) as Product[])
        : [];
      const byId = new Map<number, Product>();
      for (const p of server) if (p?.id) byId.set(Number(p.id), p);

      const localIds = localFavorites().filter((id) => !byId.has(id));
      if (localIds.length) {
        // محصولات محلی که سرور ندارد (حالت مهمان) — از لیست فروشگاه پیدا کن
        const all = await productsApi.list({ per_page: 100 }).catch(() => null);
        for (const p of all?.data ?? []) if (localIds.includes(Number(p.id))) byId.set(Number(p.id), p);
      }
      return { data: [...byId.values()] };
    },
    retry: false,
  });

  const remove = async (id: number) => {
    setLocalFavorite(id, false);
    if (getToken()) await api.delete(`/user/favorites/${id}`).catch(() => null);
    qc.invalidateQueries({ queryKey: ["favorites"] });
  };

  const items = data?.data ?? [];

  return (
    <AccountShell>
      <h1 className="mb-4 text-right text-xl font-bold text-ink-secondary">علاقه‌مندی‌ها</h1>

      {isLoading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-sm text-ink-muted shadow-sm">
          در حال بارگذاری...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon="💜"
          title="لیست علاقه‌مندی‌های شما خالی است"
          description="روی قلب کارت محصولات بزنید تا اینجا ذخیره شوند"
          action={
            <Link href="/products" className="rounded-xl bg-brand px-6 py-2.5 text-sm font-bold text-white">
              مشاهده محصولات
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {items.map((p) => (
            <div key={p.id} className="relative">
              <ProductCardHome product={p} isInFavoritesPage />
              <button
                onClick={() => remove(p.id)}
                aria-label="حذف از علاقه‌مندی"
                className="absolute left-3 top-3 z-10 flex size-8 items-center justify-center rounded-full bg-white/90 text-danger shadow transition-transform hover:scale-110"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </AccountShell>
  );
}
