"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { PanelShell, PanelCard, PanelTable, PanelSearchBar, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminApi, type AdminProduct } from "@/lib/api/admin";
import { formatPrice } from "@/lib/design-tokens";

/**
 * Admin — Products CRUD (مرحله ۴). Real /admin/products API.
 * لیست + جستجو + تغییر وضعیت + ویرایش/حذف با PanelTable واحد.
 */
export default function AdminProductsPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-products", page, q],
    queryFn: () => adminApi.products.list({ page, q: q || undefined, per_page: 15 } as Record<string, string | number>),
  });

  const toggle = useMutation({
    mutationFn: (id: number) => adminApi.products.toggleStatus(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-products"] }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.products.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-products"] }),
  });


  const rows: AdminProduct[] = Array.isArray(data?.data) ? (data!.data as AdminProduct[]) : [];
  const columns: PanelColumn<AdminProduct>[] = [
    { key: "id", header: "#", render: (p) => <span className="num text-ink-muted">{p.id}</span> },
    { key: "name", header: "نام محصول", render: (p) => <span className="font-medium text-ink">{p.name ?? p.title}</span> },
    { key: "price", header: "قیمت", render: (p) => <span className="num">{p.price ? formatPrice(p.price) : "—"}</span> },
    { key: "status", header: "وضعیت", render: (p) => <StatusBadge status={p.status ?? "ACTIVE"} /> },
    {
      key: "actions",
      header: "عملیات",
      render: (p) => (
        <div className="flex gap-1.5">
          <button
            onClick={() => toggle.mutate(p.id)}
            className="rounded-lg bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-3 py-1.5 text-xs text-ink-secondary hover:bg-surface-lavender"
          >
            تغییر وضعیت
          </button>
          <button
            onClick={() => router.push(`/admin/products/${p.id}/edit`)}
            className="rounded-lg bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-3 py-1.5 text-xs text-ink-secondary hover:bg-surface-lavender"
          >
            ویرایش
          </button>
          <button
            onClick={() => { if (confirm(`حذف محصول ${p.id}؟`)) remove.mutate(p.id); }}
            className="rounded-lg px-3 py-1.5 text-xs text-danger hover:bg-danger/10"
          >
            حذف
          </button>
        </div>
      ),
    },
  ];

  return (
    <PanelShell
      title="مدیریت محصولات"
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
      <PanelCard
        title="محصولات"
        action={
          <div className="flex items-center gap-2">
            <PanelSearchBar value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="جستجوی محصول..." />
            <button
              onClick={() => router.push("/admin/products/new")}
              className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
            >
              + محصول جدید
            </button>
          </div>
        }
      >

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت محصولات" description="اتصال به سرور برقرار نشد — دوباره تلاش کنید" />
        ) : rows.length === 0 ? (
          <EmptyState icon="🧱" title="محصولی یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "اولین محصول را اضافه کنید"} />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="محصولی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
