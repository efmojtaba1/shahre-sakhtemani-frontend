"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi, type SupplierOrder } from "@/lib/api/supplier";

/** Supplier — سفارش‌های من (مرحله ۵): لیست + علامت‌گذاری ارسال‌شده. */
export default function SupplierOrdersPage() {
  const qc = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-orders"],
    queryFn: () => supplierApi.orders.list(),
  });

  const ship = useMutation({
    mutationFn: (shipmentId: number) => supplierApi.orders.markShipped(shipmentId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["supplier-orders"] }),
  });

  const rows: SupplierOrder[] = Array.isArray(data?.data) ? (data!.data as SupplierOrder[]) : [];

  const columns: PanelColumn<SupplierOrder>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    { key: "order_number", header: "شماره سفارش", render: (r) => <span className="num font-medium text-ink">{r.order_number ?? "—"}</span> },
    { key: "total", header: "مبلغ", render: (r) => <span className="num">{r.total ? new Intl.NumberFormat("en-US").format(Number(r.total)) : "—"}</span> },
    { key: "status", header: "وضعیت", render: (r) => <StatusBadge status={String(r.shipment?.status ?? r.status ?? "PENDING")} /> },
    {
      key: "actions",
      header: "عملیات",
      render: (r) =>
        r.shipment?.id ? (
          <button
            onClick={() => ship.mutate(r.shipment!.id!)}
            disabled={ship.isPending}
            className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-bold text-success hover:bg-success/20 disabled:opacity-60"
          >
            ارسال شد
          </button>
        ) : (
          <span className="text-xs text-ink-muted">—</span>
        ),
    },
  ];

  return (
    <PanelShell
      title="سفارش‌های من"
      homeHref="/supplier"
      nav={[
        { href: "/supplier", label: "داشبورد", icon: "🏠" },
        { href: "/supplier/products", label: "محصولات", icon: "🧱" },
        { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
        { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
      ]}
    >
      <PanelCard title="سفارش‌ها">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت سفارش‌ها" description="اتصال به سرور برقرار نشد" />
        ) : rows.length === 0 ? (
          <EmptyState icon="📦" title="سفارشی ندارید" description="به‌محض ثبت سفارش، اینجا نمایش داده می‌شود" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="سفارشی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
