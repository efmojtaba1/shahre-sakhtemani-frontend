"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi, type SupplierSettlement } from "@/lib/api/supplier";
import { formatPriceInput } from "@/lib/design-tokens";

/** Supplier — تسویه حساب‌ها (مرحله ۵): لیست + درخواست تسویه جدید. */
export default function SupplierSettlementsPage() {
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-settlements"],
    queryFn: () => supplierApi.settlements.list(),
  });

  const request = useMutation({
    mutationFn: () => supplierApi.settlements.request({ amount: Number(amount.replace(/,/g, "")) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["supplier-settlements"] });
      setAmount("");
      setOk(true);
      setErr(null);
    },
    onError: () => {
      setOk(false);
      setErr("درخواست ثبت نشد — مبلغ را چک کنید");
    },
  });

  const rows: SupplierSettlement[] = Array.isArray(data?.data) ? (data!.data as SupplierSettlement[]) : [];

  const columns: PanelColumn<SupplierSettlement>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    { key: "amount", header: "مبلغ", render: (r) => <span className="num font-medium text-ink">{r.amount ? new Intl.NumberFormat("en-US").format(Number(r.amount)) : "—"}</span> },
    { key: "status", header: "وضعیت", render: (r) => <StatusBadge status={String(r.status ?? "PENDING")} /> },
  ];

  return (
    <PanelShell
      title="تسویه حساب‌ها"
      homeHref="/supplier"
      nav={[
        { href: "/supplier", label: "داشبورد", icon: "🏠" },
        { href: "/supplier/products", label: "محصولات", icon: "🧱" },
        { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
        { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
      ]}
    >
      <PanelCard title="درخواست تسویه جدید">
        <div className="mb-5 flex gap-3">
          <input
            placeholder="مبلغ (تومان)"
            dir="ltr"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(formatPriceInput(e.target.value))}
            className="num h-11 flex-1 rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none"
          />
          <button
            onClick={() => request.mutate()}
            disabled={request.isPending || !amount}
            className="h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {request.isPending ? "..." : "ثبت درخواست"}
          </button>
        </div>
        {ok && <p className="mb-3 text-sm text-success">درخواست تسویه ثبت شد</p>}
        {err && <p className="mb-3 text-sm text-danger">{err}</p>}

        <PanelCard title="تاریخچه تسویه‌ها">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
              ))}
            </div>
          ) : isError ? (
            <EmptyState icon="⚠️" title="خطا در دریافت داده" />
          ) : rows.length === 0 ? (
            <EmptyState icon="💰" title="تسویه‌ای ثبت نشده" description="اولین درخواست تسویه را ثبت کنید" />
          ) : (
            <PanelTable columns={columns} data={rows} emptyMessage="تسویه‌ای یافت نشد" />
          )}
        </PanelCard>
      </PanelCard>
    </PanelShell>
  );
}
