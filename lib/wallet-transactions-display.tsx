import type { DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import type { MockWalletTx } from "@/data/mock-panel-data";
import { formatAmountDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";

export type WalletTxRow = MockWalletTx & { balance_after: number };

const TX_TYPE_KEYS: Record<MockWalletTx["type"], string> = {
  deposit: "wallet.txType.deposit",
  withdraw: "wallet.txType.withdraw",
  purchase: "wallet.txType.purchase",
  refund: "wallet.txType.refund",
};

/** موجودی پس از هر تراکنش — فرض: تراکنش‌ها نزولی (جدیدترین اول) */
export function enrichWalletTransactionsWithBalanceAfter(
  transactions: MockWalletTx[],
  currentBalance: number,
  limit?: number
): WalletTxRow[] {
  let running = currentBalance;
  const source = limit != null ? transactions.slice(0, limit) : transactions;

  return source.map((tx) => {
    const row: WalletTxRow = { ...tx, balance_after: running };
    running -= tx.amount;
    return row;
  });
}

export function formatWalletAmountValue(
  amount: number,
  locale: LocaleCode
): string {
  if (!Number.isFinite(amount) || amount === 0) {
    return formatAmountDigits(0, locale);
  }

  const formatted = formatAmountDigits(Math.abs(amount), locale);
  if (amount > 0) return `+${formatted}`;
  return `−${formatted}`;
}

type WalletTxColumnsOptions = {
  t: (key: string, vars?: { unit: string }) => string;
  formatDate: (iso: string) => string;
  locale: LocaleCode;
  unitVars: { unit: string };
  /** ستون شرح — صفحه همه تراکنش‌ها */
  includeDescription?: boolean;
};

export function buildWalletTxColumns({
  t,
  formatDate,
  locale,
  unitVars,
  includeDescription = false,
}: WalletTxColumnsOptions): DataTableColumn<WalletTxRow>[] {
  const typeWidth = includeDescription ? "w-[16%]" : "w-[24%]";
  const amountWidth = includeDescription ? "w-[18%]" : "w-[26%]";
  const balanceWidth = includeDescription ? "w-[20%]" : "w-[30%]";
  const dateWidth = includeDescription ? "w-[16%]" : "w-[20%]";

  const columns: DataTableColumn<WalletTxRow>[] = [
    {
      key: "date",
      header: t("admin.date"),
      align: "center",
      className: `${dateWidth} min-w-0`,
      render: (row) => (
        <span className="block truncate">{formatDate(row.created_at)}</span>
      ),
    },
    {
      key: "type",
      header: t("wallet.colType"),
      align: "center",
      className: `${typeWidth} min-w-0`,
      render: (row) => (
        <span className="block truncate">{t(TX_TYPE_KEYS[row.type])}</span>
      ),
    },
    {
      key: "amount",
      header: t("wallet.colAmount", unitVars),
      align: "center",
      className: `${amountWidth} min-w-0`,
      render: (row) => (
        <span
          className={
            row.amount >= 0
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-red-500"
          }
          dir="ltr"
        >
          {formatWalletAmountValue(row.amount, locale)}
        </span>
      ),
    },
    {
      key: "balance_after",
      header: t("wallet.colBalanceAfter", unitVars),
      align: "center",
      className: `${balanceWidth} min-w-0`,
      render: (row) => (
        <span className="font-dana-medium tabular-nums" dir="ltr">
          {formatAmountDigits(row.balance_after, locale)}
        </span>
      ),
    },
  ];

  if (includeDescription) {
    columns.push({
      key: "description",
      header: t("wallet.colDescription"),
      align: "center",
      className: "w-[30%] min-w-0 max-w-[30%]",
      render: (row) => (
        <span className="block truncate" title={row.description}>
          {row.description}
        </span>
      ),
    });
  }

  return columns;
}
