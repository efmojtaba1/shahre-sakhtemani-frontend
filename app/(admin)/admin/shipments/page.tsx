"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminExtrasApi } from "@/lib/api/admin";

/** Admin — مرسولات (P3 gap) */
export default function AdminShipmentsPage() {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-shipments"],
    queryFn: () => adminExtrasApi.shipments.list(),
  });

  const act = useMutation({
    mutationFn: (id: number) => adminExtrasApi.shipments.update(id, { status: "delivered" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-shipments"] }),
  });

  const rows: (Record<string, unknown> & { id: number })[] = Array.isArray(data?.data)
      ? (data.data as (Record<string, unknown> & { id: number })[])
      : [];

  const columns: PanelColumn<Record<string, unknown> & { id: number }>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{String(r.id)}</span> },
    { key: "status", header: "وضعیت", render: (r) => <span className="text-ink">{String(r.status ?? "—")}</span> },
    { key: "tracking_code", header: "کد رهگیری", render: (r) => <span className="text-ink">{String(r.tracking_code ?? "—")}</span> },
    { key: "created_at", header: "تاریخ", render: (r) => <span className="text-ink">{String(r.created_at ?? "—")}</span> },
    {
      key: "actions",
      header: "عملیات",
      render: (r) => (
        <button
          onClick={() => act.mutate(Number(r.id))}
          disabled={act.isPending}
          className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-bold text-success hover:bg-success/20 disabled:opacity-60"
        >
          تحویل شد
        </button>
      ),
    },
  ];

  return (
    <PanelShell
      title="مرسولات"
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
      <PanelCard title="مرسولات">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت داده" />
        ) : rows.length === 0 ? (
          <EmptyState icon="🚚" title="موردی یافت نشد" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="موردی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
