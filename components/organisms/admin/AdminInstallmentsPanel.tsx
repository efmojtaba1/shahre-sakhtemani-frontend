"use client";

import { useState } from "react";
import Link from "next/link";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useInstallments,
  usePayInstallment,
} from "@/hooks/queries/use-admin-finance";
import type { InstallmentRow } from "@/types/admin-accounting";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: "در انتظار", cls: "text-amber-500" },
  partially_paid: { label: "پرداخت جزئی", cls: "text-blue-500" },
  paid: { label: "پرداخت‌شده", cls: "text-emerald-600" },
  overdue: { label: "معوق", cls: "text-red-500" },
};

/**
 * پنل اقساط و چک‌ها — فاز ۶: لیست اقساط (با فیلتر معوق) و ثبت پرداخت
 */
export function AdminInstallmentsPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const { data: rows = [], isLoading } = useInstallments(
    onlyOverdue ? { overdue: true } : undefined
  );
  const pay = usePayInstallment();

  const [payTarget, setPayTarget] = useState<InstallmentRow | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  const openPayForm = (r: InstallmentRow) => {
    setPayTarget(r);
    setAmount(String(r.amount - r.paid_amount));
    setMethod("cash");
    setReference("");
    setError("");
  };

  const submitPay = () => {
    if (!payTarget) return;
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 1) {
      setError("مبلغ پرداخت نامعتبر است.");
      return;
    }
    pay.mutate(
      {
        installmentId: payTarget.id,
        amount: value,
        method,
        reference: reference || undefined,
      },
      {
        onSuccess: () => setPayTarget(null),
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const columns = [
    {
      key: "order",
      header: "سفارش",
      render: (r: InstallmentRow) =>
        r.order ? (
          <Link
            href={`/admin/orders/${r.order.order_number}`}
            className="text-xs text-blue-500 hover:underline"
          >
            <span dir="ltr">{r.order.order_number}</span>
          </Link>
        ) : (
          `#${r.order_id}`
        ),
    },
    {
      key: "no",
      header: "قسط",
      render: (r: InstallmentRow) => <span dir="ltr">{r.installment_number}</span>,
    },
    {
      key: "amount",
      header: "مبلغ",
      render: (r: InstallmentRow) => <span dir="ltr">{formatMoney(r.amount)}</span>,
    },
    {
      key: "paid",
      header: "پرداخت‌شده",
      render: (r: InstallmentRow) => <span dir="ltr">{formatMoney(r.paid_amount)}</span>,
    },
    {
      key: "due",
      header: "سررسید",
      render: (r: InstallmentRow) => formatDateTime(r.due_at),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r: InstallmentRow) => {
        const overdue =
          r.status !== "paid" && new Date(r.due_at).getTime() < Date.now();
        const s = overdue
          ? STATUS_LABELS.overdue
          : (STATUS_LABELS[r.status] ?? { label: r.status, cls: "" });
        return <span className={`text-xs font-dana-medium ${s.cls}`}>{s.label}</span>;
      },
    },
    {
      key: "cheques",
      header: "چک‌ها",
      render: (r: InstallmentRow) => {
        const cheques = r.cheques ?? [];
        if (cheques.length === 0) return "—";
        return (
          <span className="text-[11px]" dir="ltr">
            {cheques.map((c) => `#${c.id} (${c.status})`).join("، ")}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: InstallmentRow) =>
        r.status !== "paid" ? (
          <Button
            className="!py-1 !px-2 !text-xs"
            onClick={() => openPayForm(r)}
          >
            ثبت پرداخت
          </Button>
        ) : (
          "—"
        ),
    },
  ];

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          اقساط و چک‌ها
        </h2>
        <label className="flex cursor-pointer items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
          <input
            type="checkbox"
            checked={onlyOverdue}
            onChange={(e) => setOnlyOverdue(e.target.checked)}
            className="h-4 w-4 accent-orange-500"
          />
          فقط معوق‌ها
        </label>
      </div>

      {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

      {/* فرم پرداخت قسط */}
      {payTarget && (
        <div className="shrink-0 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-500/30 dark:bg-orange-500/10">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            پرداخت قسط #{payTarget.installment_number} سفارش{" "}
            <span dir="ltr">{payTarget.order?.order_number ?? payTarget.order_id}</span> —
            باقیمانده: <span dir="ltr">{formatMoney(payTarget.amount - payTarget.paid_amount)}</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="number"
              dir="ltr"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مبلغ (تومان)"
              className="w-40 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            >
              <option value="cash">نقدی</option>
              <option value="pos">کارتخوان</option>
              <option value="card_to_card">کارت‌به‌کارت</option>
              <option value="wallet">کیف پول</option>
            </select>
            <input
              type="text"
              dir="ltr"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="شماره پیگیری (اختیاری)"
              className="w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={pay.isPending}
              onClick={submitPay}
            >
              {pay.isPending ? "در حال ثبت…" : "ثبت پرداخت"}
            </Button>
            <Button
              variant="ghost"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setPayTarget(null)}
            >
              انصراف
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`installments-${rows.length}-${onlyOverdue}`}>
          <DataTable<InstallmentRow>
            columns={columns}
            data={rows}
            emptyMessage="قسطی ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
