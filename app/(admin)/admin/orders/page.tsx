"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, PanelSearchBar, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { ApiError401 } from "@/components/ui/ApiErrorState";
import { adminApi, type AdminOrder } from "@/lib/api/admin";
import { formatPrice } from "@/lib/design-tokens";

/** Admin — سفارش‌ها (مرحله ۴). Real API. */
const ORDER_STATUSES = ["pending", "processing", "shipped", "completed", "canceled"] as const;

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-orders", q],
    queryFn: () => adminApi.orders.list(),
  });

  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      adminApi.orders.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-orders"] }),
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
      render: (r) => (
        <select
          value={String(r.status ?? "pending")}
          onChange={(e) => changeStatus.mutate({ id: r.id, status: e.target.value })}
          disabled={changeStatus.isPending}
          className="h-9 rounded-lg border border-gray-200/80 bg-white px-2 text-xs text-ink outline-none transition focus:border-brand/60 dark:border-white/10 dark:bg-zinc-900 dark:text-gray-200"
        >
          {ORDER_STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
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
          <ApiError401 />
        ) : rows.length === 0 ? (
          <EmptyState icon="📦" title="موردی یافت نشد" description="به‌محض ثبت، اینجا نمایش داده می‌شود" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="موردی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
