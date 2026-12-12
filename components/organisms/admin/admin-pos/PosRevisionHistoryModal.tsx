"use client";

import type { LocaleCode } from "@/types";
import type { PosOrder, PosOrderRevision } from "@/types/pos";
import { PosRevision } from "./PosFormSections";

export interface PosRevisionHistoryModalProps {
  order: PosOrder | null;
  onClose: () => void;
  revisions: PosOrderRevision[];
  isLoading: boolean;
  error: Error | null;
  locale: LocaleCode;
  t: (key: string) => string;
  formatMoney: (amount: number) => string;
}

/** مودال تاریخچهٔ بازنگری‌های یک فاکتور POS */
export function PosRevisionHistoryModal({
  order,
  onClose,
  revisions,
  isLoading,
  error,
  locale,
  t,
  formatMoney,
}: PosRevisionHistoryModalProps) {
  if (!order) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-revision-history-title"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <h3
            id="pos-revision-history-title"
            className="font-dana-demibold text-lg text-zinc-800 dark:text-white"
          >
            {t("admin.posRevisionHistory")} — {order.order_number}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
            aria-label={t("common.close")}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="pos-invoices-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-gray-400">
              {t("admin.posRevisionLoading")}
            </p>
          ) : error ? (
            <p role="alert" className="py-8 text-center text-sm text-red-500">
              {error.message}
            </p>
          ) : revisions.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              {t("admin.posRevisionEmpty")}
            </p>
          ) : (
            revisions.map((revision) => (
          <PosRevision
            key={revision.id}
            revision={revision}
            locale={locale}
            t={t}
            formatMoney={formatMoney}
          />
        ))
          )}
        </div>
      </div>
    </div>
  );
}
