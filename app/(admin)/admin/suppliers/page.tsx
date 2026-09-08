"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, PanelSearchBar, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminApi, type AdminSupplier } from "@/lib/api/admin";

/** Admin — فروشندگان (مرحله ۴). Real API. */
export default function AdminSuppliersPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-suppliers", q],
    queryFn: () => adminApi.suppliers.list(),
  });

  const verify = useMutation({
    mutationFn: (id: number) => adminApi.suppliers.verify(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-suppliers"] }),
  });

  const rows: AdminSupplier[] = Array.isArray(data?.data) ? (data!.data as AdminSupplier[]) : [];

  const columns: PanelColumn<AdminSupplier>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    { key: "status", header: "وضعیت", render: (r) => <StatusBadge status={String(r.status ?? "PENDING")} /> },
    {
      key: "actions",
      header: "عملیات",
      render: (r) => (
        <div className="flex gap-1.5">
          <button
            onClick={() => verify.mutate(r.id)}
            className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-bold text-success hover:bg-success/20"
          >
            تایید
          </button>
        </div>
      ),
    },
  ];

  return (
    <PanelShell
      title="فروشندگان"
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
        title="فروشندگان"
        action={<PanelSearchBar value={q} onChange={setQ} placeholder="جستجو..." />}
      >
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت داده" description="اتصال به سرور برقرار نشد" />
        ) : rows.length === 0 ? (
          <EmptyState icon="🏭" title="موردی یافت نشد" description="به‌محض ثبت، اینجا نمایش داده می‌شود" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="موردی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
