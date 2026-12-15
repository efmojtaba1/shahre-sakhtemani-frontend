"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useEffect, useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ADMIN_FINANCE_UI_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useAdjustmentNotes,
  useCreateAdjustmentNote,
} from "@/hooks/queries/use-admin-finance";
import type { AdjustmentNoteRow } from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";

/**
 * مودال ثبت اصلاحیهٔ سفارش — credit note (تخفیف بعدی/اصلاح کاهنده)
 * و debit note (کم‌فروشی/اصلاح افزاینده) با سند حسابداری متوازن.
 * از دکمهٔ «اصلاحیه جدید» در هدر فرم مشاهدهٔ سفارش باز می‌شود.
 */
export function AdminAdjustmentNoteCreateModal({
  orderNumber,
  open,
  onClose,
}: {
  orderNumber: string;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const create = useCreateAdjustmentNote(orderNumber);

  const [type, setType] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  // بستن با Escape + قفل اسکرول پس‌زمینه
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !create.isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, create.isPending]);

  // ریست فرم هنگام باز شدن — حین رندر (جایگزین useEffect)
  const [prevOpen, setPrevOpen] = useState<boolean | null>(null);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setType("credit");
      setAmount("");
      setReason("");
      setError("");
    }
  }

  if (!open) return null;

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
        onSuccess: () => onClose(),
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-adjustment-create-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        aria-label={t("common.close")}
        disabled={create.isPending}
        onClick={onClose}
      />
      <div className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3
            id="admin-adjustment-create-title"
            className="font-dana-demibold text-sm text-zinc-700 dark:text-white"
          >
            اصلاحیه جدید
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={create.isPending}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.close")}</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 px-4 py-4">
          <SelectMenu
            value={type}
            onChange={(next) => setType(next as "credit" | "debit")}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            options={[
              { value: "credit", label: "کاهنده — تخفیف بعدی / اصلاح به نفع مشتری" },
              { value: "debit", label: "افزاینده — کم‌فروشی / اصلاح به ضرر مشتری" },
            ]}
          />
          <input
            type="number"
            dir="ltr"
            min={1000}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="مبلغ (تومان)"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          />
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="علت اصلاحیه"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          />
          {error && <p className="text-xs font-dana text-red-500">{error}</p>}
          <p className="text-[11px] font-dana text-zinc-400 dark:text-gray-500">
            هر اصلاحیه بلافاصله سند حسابداری متوازن ثبت می‌کند؛ کاهنده از پرداخت باقی‌مانده
            سفارش بیشتر نمی‌شود.
          </p>
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
          <Button
            className="!py-1.5 !px-4 !text-xs"
            disabled={create.isPending}
            onClick={submit}
          >
            {create.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * پنل اصلاحیه‌های سفارش — لیست اصلاحیه‌های ثبت‌شده.
 * ثبت اصلاحیهٔ جدید از دکمهٔ «اصلاحیه جدید» در هدر فرم مشاهدهٔ سفارش
 * (مودال AdminAdjustmentNoteCreateModal) انجام می‌شود.
 */
export function AdminAdjustmentNotesPanel({ orderNumber }: { orderNumber: string }) {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: notes = [], isLoading, isError, error } = useAdjustmentNotes(orderNumber);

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
    <div className={`admin-order-adjustment-ui flex min-h-0 flex-1 flex-col gap-3 ${ADMIN_FINANCE_UI_CLASS}`}>
      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : isError ? (
        // قبلاً خطای بارگذاری بی‌صدا با لیست خالی یکی می‌شد و پیام
        // «اصلاحیه‌ای ثبت نشده» نشان داده می‌شد؛ حالا خطای واقعی دیده می‌شود.
        <p className="font-dana text-sm text-red-500">
          {error instanceof Error && error.message
            ? error.message
            : "بارگذاری اصلاحیه‌ها ناموفق بود."}
        </p>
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
