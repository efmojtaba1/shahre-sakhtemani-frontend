"use client";

import { Input } from "@/components/atoms/Input";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { AdminLocaleDateField } from "@/components/molecules/admin/AdminLocaleDateField";
import { IRAN_BANK_NAMES } from "@/lib/iran-banks";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";

/** گزینه‌های فیلد نام بانک — ثابت است، پس بیرون از کامپوننت ساخته می شود */
const BANK_OPTIONS = IRAN_BANK_NAMES.map((name, id) => ({ id, name }));

/** ردیفی از فاکتور خرید که پیش از ثبت به اطلاعات تکمیلی نیاز دارد */
export interface PurchaseDetailRow {
  /** اندیس ردیف در paymentRows */
  index: number;
  method: "cheque" | "card_to_card";
  amount: number;
  /** تاریخ چک (همان سررسید ردیف) */
  date?: string;
  bankName?: string;
  sayadId?: string;
  /** شماره سری چک */
  serialNumber?: string;
  /** ۴ رقم آخر کارت مبدأ (کارت به کارت) */
  cardLast4?: string;
  /** شماره پیگیری کارت‌به‌کارت */
  reference?: string;
}

export interface PurchaseDetailPatch {
  date?: string;
  bankName?: string;
  sayadId?: string;
  serialNumber?: string;
  cardLast4?: string;
  reference?: string;
}

export interface PurchasePaymentDetailsModalProps {
  open: boolean;
  rows: PurchaseDetailRow[];
  onChange: (index: number, patch: PurchaseDetailPatch) => void;
  note: string;
  onNoteChange: (value: string) => void;
  error?: string;
  submitting?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  formatMoney: (amount: number) => string;
}

/**
 * مودال پیش از ثبت فاکتور خرید: مشخصات چک (تاریخ، بانک، شناسه صیاد، شماره سری)،
 * مشخصات کارت‌به‌کارت (بانک، ۴ رقم آخر کارت، شماره پیگیری) و یادداشت فاکتور.
 * ردیف «امانی» به این اطلاعات نیاز ندارد؛ فقط تاریخ سررسیدش در فرم است.
 */
export function PurchasePaymentDetailsModal({
  open,
  rows,
  onChange,
  note,
  onNoteChange,
  error,
  submitting = false,
  onConfirm,
  onClose,
  formatMoney,
}: PurchasePaymentDetailsModalProps) {
  if (!open) return null;

  const cheques = rows.filter((row) => row.method === "cheque");
  const cards = rows.filter((row) => row.method === "card_to_card");

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] print:hidden">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
            اطلاعات تکمیلی پرداخت
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
            aria-label="بستن"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="scrollbar-ghost flex-1 overflow-y-auto px-5 py-4">
          <div className="flex flex-col gap-4">
            {cheques.map((row, i) => (
              <div
                key={`cheque-${row.index}`}
                className="rounded-2xl border border-gray-100 p-3 dark:border-white/10"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-dana-medium text-sm text-zinc-700 dark:text-white">
                    چک{cheques.length > 1 ? ` ${i + 1}` : ""}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatMoney(row.amount)}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <AdminLocaleDateField
                    label="تاریخ چک"
                    value={row.date ?? ""}
                    onChange={(value) => onChange(row.index, { date: value })}
                    trailingIcon="calendar"
                  />
                  <SearchableSelect
                    label="نام بانک"
                    placeholder="از لیست انتخاب یا تایپ کنید"
                    options={BANK_OPTIONS}
                    value={row.bankName ?? ""}
                    onChange={(name) => onChange(row.index, { bankName: name })}
                    allowCustom
                    clearOnEmpty
                  />
                  <Input
                    label="شناسه صیاد"
                    dir="ltr"
                    inputMode="numeric"
                    value={row.sayadId ?? ""}
                    onChange={(e) => onChange(row.index, { sayadId: e.target.value })}
                  />
                  <Input
                    label="شماره سری چک"
                    dir="ltr"
                    inputMode="numeric"
                    value={row.serialNumber ?? ""}
                    onChange={(e) => onChange(row.index, { serialNumber: e.target.value })}
                  />
                </div>
              </div>
            ))}

            {cards.map((row) => (
              <div
                key={`card-${row.index}`}
                className="rounded-2xl border border-gray-100 p-3 dark:border-white/10"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-dana-medium text-sm text-zinc-700 dark:text-white">
                    کارت به کارت
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatMoney(row.amount)}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <SearchableSelect
                    label="نام بانک"
                    placeholder="از لیست انتخاب یا تایپ کنید"
                    options={BANK_OPTIONS}
                    value={row.bankName ?? ""}
                    onChange={(name) => onChange(row.index, { bankName: name })}
                    allowCustom
                    clearOnEmpty
                  />
                  <Input
                    label="۴ رقم آخر کارت"
                    dir="ltr"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={row.cardLast4 ?? ""}
                    onChange={(e) => onChange(row.index, { cardLast4: e.target.value })}
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="شماره پیگیری / مرجع"
                      dir="ltr"
                      inputMode="numeric"
                      value={row.reference ?? ""}
                      onChange={(e) => onChange(row.index, { reference: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            ))}

            <div>
              <label
                htmlFor="purchase-invoice-note"
                className="mb-1 block text-sm font-dana text-zinc-600 dark:text-gray-300"
              >
                یادداشت فاکتور
              </label>
              <textarea
                id="purchase-invoice-note"
                rows={2}
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
                className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none transition focus:border-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
              />
            </div>

            {error && <p className="text-xs font-dana text-red-500">{error}</p>}
          </div>
        </div>

        <div className="flex gap-2 border-t border-gray-100 px-5 py-4 dark:border-white/10">
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap`}
          >
            {submitting ? "در حال ثبت…" : "ثبت فاکتور خرید"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
          >
            انصراف
          </button>
        </div>
      </div>
    </div>
  );
}
