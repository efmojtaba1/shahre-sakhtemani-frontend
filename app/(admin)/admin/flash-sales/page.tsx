"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminExtrasApi } from "@/lib/api/admin";

/** Admin — فروش‌های ویژه (P3): لیست + ایجاد ساده */
export default function AdminFlashSalesPage() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-flashSales"],
    queryFn: () => adminExtrasApi.flashSales.list(),
  });

  const create = useMutation({
    mutationFn: () => adminExtrasApi.flashSales.create({ name: name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-flashSales"] });
      setName("");
    },
    onError: () => setErr("ثبت نشد"),
  });

  const rows: (Record<string, unknown> & { id: number })[] = Array.isArray(data?.data)
      ? (data.data as (Record<string, unknown> & { id: number })[])
      : [];

  const columns: PanelColumn<Record<string, unknown> & { id: number }>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{String(r.id)}</span> },
    { key: "name", header: "نام", render: (r) => <span className="text-ink">{String(r.name ?? "—")}</span> },
    { key: "status", header: "وضعیت", render: (r) => <span className="text-ink">{String(r.status ?? "—")}</span> },
  ];

  return (
    <PanelShell
      title="فروش‌های ویژه"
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
      <PanelCard title="فروش‌های ویژه">
        <div className="mb-4 flex gap-2">
          <input
            placeholder="نام کمپین فروش ویژه"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11 flex-1 rounded-xl bg-field px-4 text-sm outline-none"
          />
          <button
            onClick={() => create.mutate()}
            disabled={create.isPending || !name.trim()}
            className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {create.isPending ? "..." : "افزودن"}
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
          <EmptyState icon="⚠️" title="خطا در دریافت داده" />
        ) : rows.length === 0 ? (
          <EmptyState icon="⚡" title="موردی یافت نشد" description="اولین مورد را اضافه کنید" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="موردی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
