"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useBankAccounts,
  useBankTransactions,
  useCreateBankAccount,
  useCreateBankTransaction,
  useMatchBankTransaction,
} from "@/hooks/queries/use-admin-finance";
import type { BankAccountRow, BankTransactionRow } from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";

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
  const createAccount = useCreateBankAccount();
  const createTransaction = useCreateBankTransaction(selectedAccount ?? 0);
  const [error, setError] = useState("");

  // فرم حساب جدید
  const [accountFormOpen, setAccountFormOpen] = useState(false);
  const [accName, setAccName] = useState("");
  const [accBank, setAccBank] = useState("");
  const [accIban, setAccIban] = useState("");
  const [accType, setAccType] = useState("bank");

  // فرم تراکنش دستی
  const [txFormOpen, setTxFormOpen] = useState(false);
  const [txDirection, setTxDirection] = useState<"in" | "out">("in");
  const [txAmount, setTxAmount] = useState("");
  const [txDate, setTxDate] = useState("");
  const [txRef, setTxRef] = useState("");
  const [txDesc, setTxDesc] = useState("");

  const submitAccount = () => {
    setError("");
    if (!accName.trim() || !accBank.trim()) {
      setError("نام حساب و نام بانک الزامی است.");
      return;
    }
    createAccount.mutate(
      {
        name: accName.trim(),
        bank_name: accBank.trim(),
        iban: accIban.trim() || undefined,
        type: accType,
      },
      {
        onSuccess: () => {
          setAccName("");
          setAccBank("");
          setAccIban("");
          setAccountFormOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const submitTransaction = () => {
    setError("");
    if (selectedAccount == null) {
      setError("اول یک حساب انتخاب کنید.");
      return;
    }
    const amount = Number(txAmount);
    if (!Number.isFinite(amount) || amount < 1 || !txDate) {
      setError("مبلغ و تاریخ تراکنش الزامی است.");
      return;
    }
    createTransaction.mutate(
      {
        direction: txDirection,
        amount,
        transaction_date: txDate,
        reference_number: txRef.trim() || undefined,
        description: txDesc.trim() || undefined,
      },
      {
        onSuccess: () => {
          setTxAmount("");
          setTxRef("");
          setTxDesc("");
          setTxFormOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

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
          <span className="text-amber-700 dark:text-amber-400">تطبیق‌نشده</span>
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
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          تطبیق بانکی
        </h2>
        <div className="flex gap-2">
          <Button
            className="!py-1.5 !px-3 !text-xs"
            onClick={() => setAccountFormOpen((v) => !v)}
          >
            {accountFormOpen ? "بستن" : "حساب جدید"}
          </Button>
          {selectedAccount != null && (
            <Button
              className="!py-1.5 !px-3 !text-xs"
              onClick={() => setTxFormOpen((v) => !v)}
            >
              {txFormOpen ? "بستن" : "ثبت تراکنش"}
            </Button>
          )}
        </div>
      </div>

      {accountFormOpen && (
        <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            ثبت حساب جدید
          </p>
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              value={accName}
              onChange={(e) => setAccName(e.target.value)}
              placeholder="نام حساب (مثلاً بانک ملت جاری)"
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              value={accBank}
              onChange={(e) => setAccBank(e.target.value)}
              placeholder="نام بانک"
              className="w-36 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              dir="ltr"
              value={accIban}
              onChange={(e) => setAccIban(e.target.value)}
              placeholder="شبا (اختیاری)"
              className="w-52 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <SelectMenu
              value={accType}
              onChange={setAccType}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              options={[
                { value: "bank", label: "حساب بانکی" },
                { value: "pos", label: "کارتخوان" },
                { value: "card_to_card", label: "کارت‌به‌کارت" },
                { value: "cash", label: "صندوق نقدی" },
              ]}
            />
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={createAccount.isPending}
              onClick={submitAccount}
            >
              {createAccount.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت"}
            </Button>
          </div>
        </div>
      )}

      {txFormOpen && selectedAccount != null && (
        <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            ثبت تراکنش دستی صورتحساب
          </p>
          <div className="flex flex-wrap gap-3">
            <SelectMenu
              value={txDirection}
              onChange={(next) => setTxDirection(next as "in" | "out")}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              options={[
                { value: "in", label: "واریز" },
                { value: "out", label: "برداشت" },
              ]}
            />
            <input
              type="number"
              dir="ltr"
              min={1}
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="مبلغ (تومان)"
              className="w-36 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="date"
              dir="ltr"
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              dir="ltr"
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="شماره پیگیری (اختیاری)"
              className="w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <input
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="شرح (اختیاری)"
              className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={createTransaction.isPending}
              onClick={submitTransaction}
            >
              {createTransaction.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت"}
            </Button>
          </div>
        </div>
      )}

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
        <AdminLoadingState className="flex-1" />
      ) : (
        <AdminListWithScrollbarRail snapOnMobile contentKey={`bank-tx-${transactions.length}-${selectedAccount}`}>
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
