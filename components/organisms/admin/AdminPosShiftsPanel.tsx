"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { useCurrentPosShift, usePosShiftAction } from "@/hooks/queries/use-admin-finance";

function Card({ label, value, tone }: { label: string; value: string; tone?: "green" | "red" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-zinc-700 dark:bg-zinc-800">
      <p className="text-[11px] font-dana text-zinc-500 dark:text-gray-400">{label}</p>
      <p
        className={`mt-1 font-dana-medium text-sm ${
          tone === "green"
            ? "text-emerald-600 dark:text-emerald-400"
            : tone === "red"
              ? "text-red-600 dark:text-red-400"
              : "text-zinc-800 dark:text-white"
        }`}
        dir="ltr"
      >
        {value}
      </p>
    </div>
  );
}

/**
 * پنل شیفت صندوق POS — فاز ۶: باز/بسته کردن شیفت با شمارش واقعی و مغایرت
 */
export function AdminPosShiftsPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: shift, isLoading } = useCurrentPosShift();
  const action = usePosShiftAction();
  const [openingCash, setOpeningCash] = useState("");
  const [actualCash, setActualCash] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const isOpen = shift?.status === "open";

  const openShift = () => {
    setError("");
    const cash = Number(openingCash);
    if (!Number.isFinite(cash) || cash < 0) {
      setError("مبلغ موجودی اولیه نامعتبر است.");
      return;
    }
    action.mutate(
      { action: "open", openingCash: cash, note },
      { onError: (e: Error) => setError(e.message) }
    );
  };

  const closeShift = () => {
    setError("");
    if (!shift) return;
    const cash = Number(actualCash);
    if (!Number.isFinite(cash) || cash < 0) {
      setError("مبلغ شمارش واقعی نامعتبر است.");
      return;
    }
    action.mutate(
      { action: "close", shiftId: shift.id, actualCash: cash, note },
      { onError: (e: Error) => setError(e.message) }
    );
  };

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          شیفت صندوق POS
        </h2>
        <span
          className={`badge-center rounded-full px-3 py-1 text-xs font-dana-medium ${
            isOpen
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-gray-400"
          }`}
        >
          {isOpen ? "شیفت باز" : "شیفت بسته"}
        </span>
      </div>

      {isLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری…</p>
      ) : shift && isOpen ? (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-3">
            <Card label="اپراتور" value={shift.operator?.name ?? `#${shift.operator_id}`} />
            <Card label="باز شدن" value={formatDateTime(shift.opened_at)} />
            <Card label="موجودی اولیه" value={formatMoney(shift.opening_cash)} />
          </div>

          <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
            <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
              بستن شیفت — شمارش واقعی صندوق
            </p>
            <div className="flex flex-col gap-3">
              <input
                type="number"
                dir="ltr"
                min={0}
                value={actualCash}
                onChange={(e) => setActualCash(e.target.value)}
                placeholder="مبلغ نقد شمارش‌شده (تومان)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="یادداشت (اختیاری)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              {error && <p className="text-xs font-dana text-red-500">{error}</p>}
              <div>
                <Button
                  className="!py-1.5 !px-4 !text-xs"
                  disabled={action.isPending}
                  onClick={closeShift}
                >
                  {action.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "بستن شیفت"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            باز کردن شیفت جدید
          </p>
          <div className="flex flex-col gap-3">
            <input
              type="number"
              dir="ltr"
              min={0}
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              placeholder="موجودی اولیه صندوق (تومان)"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="یادداشت (اختیاری)"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            {error && <p className="text-xs font-dana text-red-500">{error}</p>}
            <div>
              <Button
                className="!py-1.5 !px-4 !text-xs"
                disabled={action.isPending}
                onClick={openShift}
              >
                {action.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "باز کردن شیفت"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <p className="shrink-0 text-[11px] font-dana text-zinc-400 dark:text-gray-500">
        هنگام بستن شیفت، نقد موردانتظار = موجودی اولیه + فروش نقدی شیفت محاسبه و مغایرت ثبت
        می‌شود.
      </p>
    </div>
  );
}
