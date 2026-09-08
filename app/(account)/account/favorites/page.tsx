"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { AccountShell } from "@/features/account/AccountShell";
import { ProductCardHome } from "@/features/products/ProductCardHome";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Product } from "@/lib/api/products";

/** Favorites per Figma «favorites»: grid of liked products with remove. */
export default function FavoritesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery<{ data: Product[] }>({
    queryKey: ["favorites"],
    queryFn: () => api.get("/user/favorites").then((r) => r.data),
    retry: false,
  });

  const remove = async (id: number) => {
    await api.delete(`/user/favorites/${id}`).catch(() => null);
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
              <ProductCardHome product={p} />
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
