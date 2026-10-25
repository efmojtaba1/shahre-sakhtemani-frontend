"use client";

import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useBankAccounts,
  useBankTransactions,
  useMatchBankTransaction,
} from "@/hooks/queries/use-admin-finance";
import type { BankAccountRow, BankTransactionRow } from "@/types/admin-accounting";

const TYPE_LABELS: Record<string, string> = {
  bank: "حساب بانکی",
  pos: "کارتخوان",
  card_to_card: "کارت‌به‌کارت",
  cash: "صندوق نقدی",
};

/**
 * پنل تطبیق بانکی — فاز ۶: حساب‌ها، صورتحساب و تطبیق دستی تراکنش‌ها با پرداخت‌ها
 */
export function AdminBankReconciliationPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: accounts = [], isLoading: accountsLoading } = useBankAccounts();
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const { data: transactions = [], isLoading: txLoading } = useBankTransactions(
    selectedAccount
  );
  const match = useMatchBankTransaction();
  const [error, setError] = useState("");

  const columns = [
    {
      key: "date",
      header: "تاریخ",
      render: (r: BankTransactionRow) => formatDateTime(r.transaction_date),
    },
    {
      key: "direction",
      header: "جهت",
      render: (r: BankTransactionRow) =>
        r.direction === "in" ? (
          <span className="text-emerald-600 dark:text-emerald-400">واریز</span>
        ) : (
          <span className="text-red-600 dark:text-red-400">برداشت</span>
        ),
    },
    {
      key: "amount",
      header: "مبلغ",
      render: (r: BankTransactionRow) => <span dir="ltr">{formatMoney(r.amount)}</span>,
    },
    {
      key: "ref",
      header: "شماره پیگیری",
      render: (r: BankTransactionRow) => (
        <span dir="ltr">{r.reference_number ?? "—"}</span>
      ),
    },
    { key: "desc", header: "شرح", render: (r: BankTransactionRow) => r.description ?? "—" },
    {
      key: "status",
      header: "وضعیت",
      render: (r: BankTransactionRow) =>
        r.status === "matched" ? (
          <span className="text-emerald-600 dark:text-emerald-400">
            تطبیق‌شده{r.matched_payment ? ` (#${r.matched_payment.id})` : ""}
          </span>
        ) : (
          <span className="text-amber-600 dark:text-amber-400">تطبیق‌نشده</span>
        ),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: BankTransactionRow) =>
        r.status === "unmatched" && selectedAccount != null ? (
          <Button
            className="!py-1 !px-2 !text-xs"
            disabled={match.isPending}
            onClick={() =>
              match.mutate(
                { accountId: selectedAccount, transactionId: r.id },
                { onError: (e: Error) => setError(e.message) }
              )
            }
          >
            تطبیق خودکار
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
          تطبیق بانکی
        </h2>
        <p className="text-xs font-dana text-zinc-500 dark:text-gray-400">
          تطبیق خودکار، تراکنش را با پرداخت هم‌مبلغ و هم‌روز تطبیق می‌دهد
        </p>
      </div>

      {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

      {/* انتخاب حساب */}
      <div className="flex shrink-0 flex-wrap gap-2">
        {accountsLoading ? (
          <p className="font-dana text-gray-500">در حال بارگذاری حساب‌ها…</p>
        ) : (
          accounts.map((a: BankAccountRow) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setSelectedAccount(a.id)}
              className={`rounded-xl border px-3 py-2 text-start text-xs transition-colors ${
                selectedAccount === a.id
                  ? "border-orange-400 bg-orange-50 dark:bg-orange-500/10"
                  : "border-gray-200 bg-white hover:border-orange-200 dark:border-zinc-700 dark:bg-zinc-800"
              }`}
            >
              <span className="block font-dana-medium text-zinc-800 dark:text-white">
                {a.name} — {a.bank_name}
              </span>
              <span className="block text-[10px] text-zinc-500 dark:text-gray-400">
                {TYPE_LABELS[a.type] ?? a.type}
                {typeof a.unmatched_count === "number" && a.unmatched_count > 0 && (
                  <span className="text-amber-600"> ({a.unmatched_count} تطبیق‌نشده)</span>
                )}
              </span>
            </button>
          ))
        )}
      </div>

      {selectedAccount == null ? (
        <p className="font-dana text-sm text-gray-500">
          برای مشاهده صورتحساب، یک حساب را انتخاب کنید.
        </p>
      ) : txLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری تراکنش‌ها…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`bank-tx-${transactions.length}-${selectedAccount}`}>
          <DataTable<BankTransactionRow>
            columns={columns}
            data={transactions}
            emptyMessage="تراکنشی برای این حساب ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
