"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminApi, type AdminMarketPrice } from "@/lib/api/admin";
import { formatPrice } from "@/lib/design-tokens";

/** Admin — قیمت روز بازار (مرحله ۴): لیست + ورود دستی. */
export default function AdminMarketPricesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({ product: "", price: "" });
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-market-prices"],
    queryFn: () => adminApi.marketPrices.list(),
  });

  const create = useMutation({
    mutationFn: () =>
      adminApi.marketPrices.create({ product: form.product, price: Number(form.price.replace(/,/g, "")) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-market-prices"] });
      setForm({ product: "", price: "" });
    },
    onError: () => setErr("ثبت نشد — فیلدها را چک کنید"),
  });

  const rows: AdminMarketPrice[] = Array.isArray(data?.data) ? (data!.data as AdminMarketPrice[]) : [];

  const columns: PanelColumn<AdminMarketPrice>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    { key: "product", header: "کالا", render: (r) => <span className="text-ink">{r.product ?? "—"}</span> },
    { key: "price", header: "قیمت", render: (r) => <span className="num">{r.price ? formatPrice(Number(r.price)) : "—"}</span> },
    { key: "date", header: "تاریخ", render: (r) => <span className="num text-ink-secondary">{r.date ?? "—"}</span> },
  ];

  return (
    <PanelShell
      title="قیمت روز بازار"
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
      <PanelCard title="ثبت قیمت جدید">
        <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input
            placeholder="نام کالا (مثلاً سیمان تیپ ۲ تهران)"
            value={form.product}
            onChange={(e) => setForm({ ...form, product: e.target.value })}
            className="h-11 rounded-xl bg-field px-4 text-sm outline-none"
          />
          <input
            placeholder="قیمت (تومان)"
            dir="ltr"
            inputMode="numeric"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="num h-11 rounded-xl bg-field px-4 text-sm outline-none"
          />
          <button
            onClick={() => create.mutate()}
            disabled={create.isPending || !form.product.trim() || !form.price}
            className="h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {create.isPending ? "..." : "ثبت"}
          </button>
        </div>
        {err && <p className="mb-3 text-sm text-danger">{err}</p>}

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت قیمت‌ها" description="اتصال به سرور برقرار نشد" />
        ) : rows.length === 0 ? (
          <EmptyState icon="💹" title="قیمتی ثبت نشده" description="اولین قیمت روز را وارد کنید" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="قیمتی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
