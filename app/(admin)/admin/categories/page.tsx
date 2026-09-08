"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, PanelSearchBar, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminApi } from "@/lib/api/admin";

/** Admin — مدیریت دسته‌بندی‌ها (مرحله ۴). Real API. */
export default function AdminCategoriesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name: "" });
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-categories", q],
    queryFn: () => adminApi.categories.list(),
  });

  const create = useMutation({
    mutationFn: () => adminApi.categories.create({ name: form.name }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setForm({ name: "" });
    },
    onError: () => setFormError("ذخیره نشد"),
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.categories.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-categories"] }),
  });

  const rows = Array.isArray(data?.data) ? data.data : [];

  return (
    <PanelShell
      title="مدیریت دسته‌بندی‌ها"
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
        title="مدیریت دسته‌بندی‌ها"
        action={<PanelSearchBar value={q} onChange={setQ} placeholder="جستجو..." />}
      >
        <div className="mb-4 flex gap-2">
          <input
            placeholder="نام دسته‌بندی"
            value={form.name}
            onChange={(e) => setForm({ name: e.target.value })}
            className="h-11 flex-1 rounded-xl bg-field px-4 text-sm outline-none"
          />
          <button
            onClick={() => create.mutate()}
            disabled={create.isPending || !form.name.trim()}
            className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {create.isPending ? "..." : "افزودن"}
          </button>
        </div>
        {formError && <p className="mb-3 text-sm text-danger">{formError}</p>}

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت داده" description="اتصال به سرور برقرار نشد" />
        ) : rows.length === 0 ? (
          <EmptyState icon="🗂️" title="موردی یافت نشد" description="اولین مورد را اضافه کنید" />
        ) : (
          <PanelTable
            columns={[
              { key: "id", header: "#", render: (r: { id: number }) => <span className="num text-ink-muted">{r.id}</span> },
              { key: "name", header: "عنوان", render: (r: { id: number } & Record<string, unknown>) => <span className="font-medium text-ink">{(r as Record<string, string>).name ?? "—"}</span> },
              {
                key: "actions",
                header: "عملیات",
                render: (r: { id: number }) => (
                  <button
                    onClick={() => { if (confirm("حذف؟")) remove.mutate(r.id); }}
                    className="rounded-lg px-3 py-1.5 text-xs text-danger hover:bg-danger/10"
                  >
                    حذف
                  </button>
                ),
              },
            ] as PanelColumn<{ id: number } & Record<string, unknown>>[]}
            data={rows as ({ id: number } & Record<string, unknown>)[]}
            emptyMessage="موردی یافت نشد"
          />
        )}
      </PanelCard>
    </PanelShell>
  );
}
