"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, PanelSearchBar, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminApi, type AdminOrder } from "@/lib/api/admin";
import { formatPrice } from "@/lib/design-tokens";

/** Admin — سفارش‌ها (مرحله ۴). Real API. */
export default function AdminOrdersPage() {
  const [q, setQ] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-orders", q],
    queryFn: () => adminApi.orders.list(),
  });

  const rows: AdminOrder[] = Array.isArray(data?.data) ? (data!.data as AdminOrder[]) : [];

  const columns: PanelColumn<AdminOrder>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    { key: "order_number", header: "شماره سفارش", render: (r) => <span className="text-ink">{r.order_number ?? "—"}</span> },
    { key: "total", header: "مبلغ", render: (r) => <span className="num text-ink">{r.total ? formatPrice(Number(r.total)) : "—"}</span> },
    { key: "status", header: "وضعیت", render: (r) => <StatusBadge status={String(r.status ?? "PENDING")} /> },
    {
      key: "actions",
      header: "عملیات",
      render: () => (
        <div className="flex gap-1.5">
          <span className="text-xs text-ink-muted">—</span>
        </div>
      ),
    },
  ];

  return (
    <PanelShell
      title="سفارش‌ها"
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
        title="سفارش‌ها"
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
          <EmptyState icon="📦" title="موردی یافت نشد" description="به‌محض ثبت، اینجا نمایش داده می‌شود" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="موردی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
