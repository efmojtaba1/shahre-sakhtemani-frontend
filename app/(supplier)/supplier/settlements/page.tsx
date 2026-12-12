"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, StatCard, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi, type SupplierSettlement } from "@/lib/api/supplier";
import { toApiError } from "@/lib/api/client";
import { formatPriceInput } from "@/lib/design-tokens";

type Row = Omit<SupplierSettlement, "id"> & { id: string };

const num = (n: number) => n.toLocaleString("en-US");

/** Supplier — تسویه و کیف پول: موجودی + درخواست واریز به شبای ثبت‌شده. */
export default function SupplierSettlementsPage() {
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [shaba, setShaba] = useState("");
  const [accountName, setAccountName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-settlements"],
    queryFn: () => supplierApi.settlements.list(),
  });

  const request = useMutation({
    mutationFn: () =>
      supplierApi.settlements.request({
        amount: Number(amount.replace(/,/g, "")),
        bank_info: { shaba: shaba.trim().toUpperCase(), name: accountName.trim() },
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["supplier-settlements"] });
      setAmount("");
      setOk(true);
      setErr(null);
    },
    onError: (e) => {
      setOk(false);
      setErr(toApiError(e).message);
    },
  });

  // api.get پاسخ کامل axios را برمی‌گرداند: response.data = بدنه {status, data, meta}
  const rows: Row[] = (Array.isArray(data?.data?.data) ? data!.data!.data : []).map((r) => ({
    ...r,
    id: r.uuid,
  }));
  const meta = data?.data?.meta;
  const shabaValid = /^IR\d{24}$/i.test(shaba.trim());

  const columns: PanelColumn<Row>[] = [
    {
      key: "amount",
      header: "مبلغ",
      render: (r) => <span className="num font-medium text-ink">{r.amount ? num(Number(r.amount)) : "—"}</span>,
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r) => <StatusBadge status={r.status_label ?? String(r.status ?? "—")} />,
    },
    {
      key: "bank",
      header: "شبا",
      render: (r) => <span className="num text-xs text-ink-secondary">{r.bank_info?.shaba ?? "—"}</span>,
    },
    {
      key: "date",
      header: "تاریخ",
      render: (r) => <span className="num text-xs text-ink-muted">{r.human_date ?? r.created_at ?? "—"}</span>,
    },
    {
      key: "note",
      header: "یادداشت",
      render: (r) => <span className="text-xs text-ink-muted">{r.admin_note ?? "—"}</span>,
    },
  ];

  return (
    <PanelShell title="تسویه و کیف پول" homeHref="/supplier">
      <div className="mb-4 grid gap-3 sm:grid-cols-2">
        <StatCard label="موجودی قابل برداشت" value={`${num(Number(meta?.withdrawable_balance ?? 0))} تومان`} icon="💰" />
        <StatCard label="در انتظار آزادسازی" value={`${num(Number(meta?.pending_balance ?? 0))} تومان`} icon="⏳" />
      </div>

      <PanelCard title="درخواست تسویه جدید">
        <div className="mb-5 space-y-3">
          <input
            placeholder="مبلغ (تومان) — حداقل ۵۰٬۰۰۰"
            dir="ltr"
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(formatPriceInput(e.target.value))}
            className="num h-11 w-full rounded-xl bg-field px-4 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
          />
          <input
            placeholder="شماره شبا (IR + ۲۴ رقم)"
            dir="ltr"
            value={shaba}
            maxLength={26}
            onChange={(e) => setShaba(e.target.value)}
            className="num h-11 w-full rounded-xl bg-field px-4 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
          />
          <input
            placeholder="نام صاحب حساب"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            className="h-11 w-full rounded-xl bg-field px-4 text-sm outline-none dark:bg-zinc-800/95 dark:text-gray-200"
          />
          <button
            onClick={() => request.mutate()}
            disabled={request.isPending || !amount || !shabaValid || !accountName.trim()}
            className="h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {request.isPending ? "..." : "ثبت درخواست"}
          </button>
          {!shabaValid && shaba.length > 0 && (
            <p className="text-xs text-danger">شبا باید با IR شروع شود و ۲۴ رقم داشته باشد.</p>
          )}
          {ok && <p className="text-sm text-success">درخواست تسویه ثبت شد</p>}
          {err && <p className="text-sm text-danger">{err}</p>}
        </div>

        <h3 className="mb-3 text-sm font-bold text-ink">تاریخچه تسویه‌ها</h3>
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
    </PanelShell>
  );
}
