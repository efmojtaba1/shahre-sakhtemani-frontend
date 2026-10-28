"use client";

import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { ADMIN_FINANCE_UI_CLASS } from "@/lib/admin-panel-layout";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useAdjustmentNotes,
  useCreateAdjustmentNote,
} from "@/hooks/queries/use-admin-finance";
import type { AdjustmentNoteRow } from "@/types/admin-accounting";

/**
 * پنل اصلاحیه‌های سفارش — فاز ۲: credit note (تخفیف بعدی/اصلاح کاهنده)
 * و debit note (کم‌فروشی/اصلاح افزاینده) با سند حسابداری متوازن
 */
export function AdminAdjustmentNotesPanel({ orderNumber }: { orderNumber: string }) {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: notes = [], isLoading } = useAdjustmentNotes(orderNumber);
  const create = useCreateAdjustmentNote(orderNumber);

  const [type, setType] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);

  const submit = () => {
    setError("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value < 1000) {
      setError("مبلغ اصلاحیه باید حداقل ۱۰۰۰ تومان باشد.");
      return;
    }
    if (!reason.trim()) {
      setError("علت اصلاحیه الزامی است.");
      return;
    }
    create.mutate(
      { type, amount: value, reason: reason.trim() },
      {
        onSuccess: () => {
          setAmount("");
          setReason("");
          setOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const columns = [
    {
      key: "type",
      header: "نوع",
      render: (r: AdjustmentNoteRow) =>
        r.type === "credit" ? (
          <span className="text-red-500">کاهنده (Credit)</span>
        ) : (
          <span className="text-emerald-600 dark:text-emerald-400">افزاینده (Debit)</span>
        ),
    },
    {
      key: "amount",
      header: "مبلغ",
      render: (r: AdjustmentNoteRow) => <span dir="ltr">{formatMoney(Number(r.amount))}</span>,
    },
    { key: "reason", header: "علت", render: (r: AdjustmentNoteRow) => r.reason },
    {
      key: "by",
      header: "ثبت‌کننده",
      render: (r: AdjustmentNoteRow) => r.creator?.name ?? "—",
    },
    {
      key: "date",
      header: "زمان",
      render: (r: AdjustmentNoteRow) => formatDateTime(r.created_at),
    },
  ];

  return (
    <div className={`flex min-h-0 flex-1 flex-col gap-3 ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          اصلاحیه‌های فروش (Credit/Debit Note)
        </h3>
        <Button
          className="!py-1 !px-3 !text-xs"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "بستن فرم" : "اصلاحیه جدید"}
        </Button>
      </div>

      {open && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <div className="flex flex-wrap gap-3">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as "credit" | "debit")}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            >
              <option value="credit">کاهنده — تخفیف بعدی / اصلاح به نفع مشتری</option>
              <option value="debit">افزاینده — کم‌فروشی / اصلاح به ضرر مشتری</option>
            </select>
            <input
              type="number"
              dir="ltr"
              min={1000}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مبلغ (تومان)"
              className="w-40 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="علت اصلاحیه"
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={create.isPending}
              onClick={submit}
            >
              {create.isPending ? "در حال ثبت…" : "ثبت"}
            </Button>
          </div>
          {error && <p className="mt-2 text-xs font-dana text-red-500">{error}</p>}
          <p className="mt-2 text-[11px] font-dana text-zinc-400 dark:text-gray-500">
            هر اصلاحیه بلافاصله سند حسابداری متوازن ثبت می‌کند؛ کاهنده از پرداخت باقی‌مانده
            سفارش بیشتر نمی‌شود.
          </p>
        </div>
      )}

      {isLoading ? (
        <p className="font-dana text-sm text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`adj-${notes.length}-${orderNumber}`}>
          <DataTable<AdjustmentNoteRow>
            columns={columns}
            data={notes}
            emptyMessage="اصلاحیه‌ای برای این سفارش ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
