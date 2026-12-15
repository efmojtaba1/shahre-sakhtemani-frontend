"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import Link from "next/link";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useAddCheque,
  useCreateInstallment,
  useInstallments,
  usePayInstallment,
  useUpdateChequeStatus,
} from "@/hooks/queries/use-admin-finance";
import type { InstallmentRow } from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: "در انتظار", cls: "text-amber-700 dark:text-amber-400" },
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

  // فرم اقساط جدید برای سفارش
  const createInstallment = useCreateInstallment();
  const [installmentFormOpen, setInstallmentFormOpen] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [installmentRows, setInstallmentRows] = useState<{ due_at: string; amount: string }[]>([
    { due_at: "", amount: "" },
  ]);

  // فرم چک برای قسط
  const addCheque = useAddCheque();
  const updateCheque = useUpdateChequeStatus();
  const [chequeTarget, setChequeTarget] = useState<InstallmentRow | null>(null);
  const [chequeNumber, setChequeNumber] = useState("");
  const [chequeBank, setChequeBank] = useState("");
  const [chequeAmount, setChequeAmount] = useState("");
  const [chequeDue, setChequeDue] = useState("");

  const submitInstallments = () => {
    setError("");
    if (!orderNumber.trim()) {
      setError("شماره سفارش الزامی است.");
      return;
    }
    const rows = installmentRows
      .filter((r) => r.due_at && Number(r.amount) > 0)
      .map((r) => ({ due_at: r.due_at, amount: Number(r.amount) }));
    if (rows.length === 0) {
      setError("حداقل یک قسط با تاریخ و مبلغ لازم است.");
      return;
    }
    createInstallment.mutate(
      { orderNumber: orderNumber.trim(), installments: rows },
      {
        onSuccess: () => {
          setOrderNumber("");
          setInstallmentRows([{ due_at: "", amount: "" }]);
          setInstallmentFormOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const submitCheque = () => {
    if (!chequeTarget) return;
    setError("");
    const value = Number(chequeAmount);
    if (!chequeNumber.trim() || !chequeBank.trim() || !Number.isFinite(value) || value < 1 || !chequeDue) {
      setError("شماره چک، بانک، مبلغ و سررسید الزامی است.");
      return;
    }
    addCheque.mutate(
      {
        installmentId: chequeTarget.id,
        direction: "received",
        cheque_number: chequeNumber.trim(),
        bank_name: chequeBank.trim(),
        amount: value,
        due_at: chequeDue,
      },
      {
        onSuccess: () => {
          setChequeTarget(null);
          setChequeNumber("");
          setChequeBank("");
          setChequeAmount("");
          setChequeDue("");
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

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
          <span className="flex flex-col gap-1 text-[11px]">
            {cheques.map((c) => (
              <span key={c.id} className="flex items-center gap-1" dir="ltr">
                #{c.id} ({c.status})
                {c.status === "received" && (
                  <button
                    type="button"
                    disabled={updateCheque.isPending}
                    onClick={() =>
                      updateCheque.mutate(
                        { chequeId: c.id, status: "deposited" },
                        { onError: (e: Error) => setError(e.message) }
                      )
                    }
                    className="rounded bg-blue-50 px-1 text-[10px] text-blue-600 dark:bg-blue-500/10"
                  >
                    واگذار به بانک
                  </button>
                )}
                {c.status === "deposited" && (
                  <button
                    type="button"
                    disabled={updateCheque.isPending}
                    onClick={() =>
                      updateCheque.mutate(
                        { chequeId: c.id, status: "cleared" },
                        { onError: (e: Error) => setError(e.message) }
                      )
                    }
                    className="rounded bg-emerald-50 px-1 text-[10px] text-emerald-600 dark:bg-emerald-500/10"
                  >
                    وصول شد
                  </button>
                )}
              </span>
            ))}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: InstallmentRow) => (
        <div className="flex flex-wrap gap-2">
          {r.status !== "paid" && (
            <Button className="!py-1 !px-2 !text-xs" onClick={() => openPayForm(r)}>
              ثبت پرداخت
            </Button>
          )}
          <Button
            variant="ghost"
            className="!py-1 !px-2 !text-xs"
            onClick={() => {
              setChequeTarget(r);
              setChequeAmount(String(r.amount - r.paid_amount));
              setChequeDue("");
            }}
          >
            چک
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          اقساط و چک‌ها
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
            <input
              type="checkbox"
              checked={onlyOverdue}
              onChange={(e) => setOnlyOverdue(e.target.checked)}
              className="h-4 w-4 accent-orange-500"
            />
            فقط معوق‌ها
          </label>
          <Button
            className="!py-1.5 !px-3 !text-xs"
            onClick={() => setInstallmentFormOpen((v) => !v)}
          >
            {installmentFormOpen ? "بستن فرم" : "اقساط جدید برای سفارش"}
          </Button>
        </div>
      </div>

      {installmentFormOpen && (
        <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            تعریف اقساط برای سفارش (جمع اقساط باید دقیقاً برابر مبلغ نهایی سفارش باشد)
          </p>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              dir="ltr"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="شماره سفارش (order_number)"
              className="w-56 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            {installmentRows.map((row, idx) => (
              <div key={idx} className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1 text-xs font-dana text-zinc-600 dark:text-gray-300">
                  سررسید
                  <input
                    type="date"
                    dir="ltr"
                    value={row.due_at}
                    onChange={(e) =>
                      setInstallmentRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, due_at: e.target.value } : r))
                      )
                    }
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
                  />
                </label>
                <label className="flex items-center gap-1 text-xs font-dana text-zinc-600 dark:text-gray-300">
                  مبلغ
                  <input
                    type="number"
                    dir="ltr"
                    min={1}
                    value={row.amount}
                    onChange={(e) =>
                      setInstallmentRows((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, amount: e.target.value } : r))
                      )
                    }
                    className="w-36 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
                  />
                </label>
                {installmentRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setInstallmentRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg bg-red-50 px-2 py-1 text-xs font-dana text-red-500 dark:bg-red-500/10"
                  >
                    حذف
                  </button>
                )}
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                className="!py-1.5 !px-3 !text-xs"
                onClick={() =>
                  setInstallmentRows((prev) => [...prev, { due_at: "", amount: "" }])
                }
              >
                + قسط بعدی
              </Button>
              <Button
                className="!py-1.5 !px-4 !text-xs"
                disabled={createInstallment.isPending}
                onClick={submitInstallments}
              >
                {createInstallment.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت اقساط"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {chequeTarget && (
        <div className="shrink-0 rounded-xl border border-orange-200 bg-orange-50 p-4 dark:border-orange-500/30 dark:bg-orange-500/10">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            ثبت چک دریافتی برای قسط #{chequeTarget.installment_number} — مانده:{" "}
            <span dir="ltr">{formatMoney(chequeTarget.amount - chequeTarget.paid_amount)}</span>
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              dir="ltr"
              value={chequeNumber}
              onChange={(e) => setChequeNumber(e.target.value)}
              placeholder="شماره چک"
              className="w-32 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              value={chequeBank}
              onChange={(e) => setChequeBank(e.target.value)}
              placeholder="بانک"
              className="w-32 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="number"
              dir="ltr"
              min={1}
              value={chequeAmount}
              onChange={(e) => setChequeAmount(e.target.value)}
              placeholder="مبلغ"
              className="w-32 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="date"
              dir="ltr"
              value={chequeDue}
              onChange={(e) => setChequeDue(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={addCheque.isPending}
              onClick={submitCheque}
            >
              {addCheque.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت چک"}
            </Button>
            <Button
              variant="ghost"
              className="!py-1.5 !px-4 !text-xs"
              onClick={() => setChequeTarget(null)}
            >
              انصراف
            </Button>
          </div>
        </div>
      )}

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
            <SelectMenu
              value={method}
              onChange={setMethod}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              options={[
                { value: "cash", label: "نقدی" },
                { value: "pos", label: "کارتخوان" },
                { value: "card_to_card", label: "کارت‌به‌کارت" },
                { value: "wallet", label: "کیف پول" },
              ]}
            />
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
              {pay.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت پرداخت"}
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
        <AdminLoadingState className="flex-1" />
      ) : (
        <AdminListWithScrollbarRail snapOnMobile contentKey={`installments-${rows.length}-${onlyOverdue}`}>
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
