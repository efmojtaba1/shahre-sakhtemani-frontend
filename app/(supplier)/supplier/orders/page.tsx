"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi, type SupplierOrder } from "@/lib/api/supplier";

type OrderRow = SupplierOrder & { id: number };

/** Supplier — سفارش‌های من: لیست مرسوله‌ها + ثبت ارسال. */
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

  // OrderShipmentResource هر ردیف یک مرسوله است؛ id جدول = shipment_id
  const rows: OrderRow[] = (Array.isArray(data?.data?.data) ? data!.data!.data : []).map((o) => ({
    ...o,
    id: o.shipment_id,
  }));

  const columns: PanelColumn<OrderRow>[] = [
    {
      key: "order_number",
      header: "شماره سفارش",
      render: (r) => <span className="num font-medium text-ink">{r.order_number ?? "—"}</span>,
    },
    {
      key: "customer",
      header: "مشتری",
      render: (r) => (
        <div className="space-y-0.5">
          <p className="text-ink">{r.customer?.name ?? "—"}</p>
          {r.customer?.phone && <p className="num text-xs text-ink-muted">{r.customer.phone}</p>}
        </div>
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r) => <StatusBadge status={r.status?.label ?? "—"} />,
    },
    {
      key: "tracking",
      header: "کد رهگیری",
      render: (r) => <span className="num text-xs text-ink-secondary">{r.tracking?.code ?? "—"}</span>,
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r) => {
        const label = r.status?.label ?? "";
        const closed = label.includes("ارسال") || label.includes("تحویل") || label.includes("لغو");
        if (closed) return <span className="text-xs text-ink-muted">—</span>;
        return (
          <button
            onClick={() => ship.mutate(r.shipment_id)}
            disabled={ship.isPending}
            className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-bold text-success hover:bg-success/20 disabled:opacity-60"
          >
            ثبت ارسال
          </button>
        );
      },
    },
  ];

  return (
    <PanelShell title="سفارش‌های من" homeHref="/supplier">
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
        {ship.isError && <p className="mt-3 text-xs text-danger">ثبت ارسال انجام نشد — دوباره تلاش کنید.</p>}
      </PanelCard>
    </PanelShell>
  );
}
