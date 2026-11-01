"use client";

import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  downloadAccountingExport,
  useBalanceSheet,
  useCashFlow,
  useGeneralLedger,
  useProfitLoss,
  useTrialBalance,
} from "@/hooks/queries/use-admin-accounting";
import type {
  BalanceSheetData,
  CashFlowData,
  GeneralLedgerRow,
  ProfitLossData,
  TrialBalanceRow,
} from "@/types/admin-accounting";

type Tab = "trial" | "pl" | "bs" | "gl" | "cf";

const TABS: { id: Tab; label: string }[] = [
  { id: "trial", label: "تراز آزمایشی" },
  { id: "pl", label: "سود و زیان" },
  { id: "bs", label: "ترازنامه" },
  { id: "gl", label: "دفتر کل" },
  { id: "cf", label: "گردش نقد" },
];

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  asset: "دارایی",
  liability: "بدهی",
  equity: "حقوق مالک",
  revenue: "درآمد",
  expense: "هزینه",
};

/** ورودی تاریخ شمسی/میلادی YYYY-MM-DD */
function DateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
      {label}
      <input
        type="date"
        dir="ltr"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-zinc-700 outline-none focus:border-orange-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
      />
    </label>
  );
}

function SummaryCard({ label, value, tone }: { label: string; value: string; tone?: "green" | "red" }) {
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

/* ─── تب تراز آزمایشی ─── */
function TrialBalanceTab({ formatMoney }: { formatMoney: (n: number) => string }) {
  const { data, isLoading } = useTrialBalance();
  if (isLoading) return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  const rows = data?.data ?? [];
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <SummaryCard label="جمع بدهکار" value={formatMoney(data?.meta.total_debit ?? 0)} />
        <SummaryCard label="جمع بستانکار" value={formatMoney(data?.meta.total_credit ?? 0)} />
        <SummaryCard
          label="توازن"
          value={data?.meta.total_debit === data?.meta.total_credit ? "متوازن ✓" : "نامتوازن ✗"}
          tone={data?.meta.total_debit === data?.meta.total_credit ? "green" : "red"}
        />
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`trial-${rows.length}`}>
        <DataTable<TrialBalanceRow>
          columns={[
            { key: "code", header: "کد", render: (r) => <span dir="ltr">{r.code}</span> },
            { key: "name", header: "حساب", render: (r) => r.name },
            { key: "type", header: "نوع", render: (r) => ACCOUNT_TYPE_LABELS[r.type] ?? r.type },
            { key: "debit", header: "بدهکار", render: (r) => <span dir="ltr">{formatMoney(r.debit)}</span> },
            { key: "credit", header: "بستانکار", render: (r) => <span dir="ltr">{formatMoney(r.credit)}</span> },
          ]}
          data={rows}
          emptyMessage="سندی ثبت نشده است."
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}

/* ─── تب سود و زیان ─── */
function ProfitLossTab({
  from,
  to,
  formatMoney,
}: {
  from: string;
  to: string;
  formatMoney: (n: number) => string;
}) {
  const { data, isLoading } = useProfitLoss(from || undefined, to || undefined);
  if (isLoading) return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  const d: ProfitLossData | undefined = data;
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="درآمد کل" value={formatMoney(d?.total_revenue ?? 0)} />
        <SummaryCard label="بهای تمام‌شده" value={formatMoney(d?.cogs ?? 0)} />
        <SummaryCard label="سود ناخالص" value={formatMoney(d?.gross_profit ?? 0)} tone="green" />
        <SummaryCard label="سود خالص" value={formatMoney(d?.net_profit ?? 0)} tone={d && d.net_profit >= 0 ? "green" : "red"} />
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`pl-${(d?.revenues?.length ?? 0) + (d?.expenses?.length ?? 0)}`}>
        <DataTable
          columns={[
            { key: "code", header: "کد", render: (r) => <span dir="ltr">{r.code}</span> },
            { key: "name", header: "شرح", render: (r) => r.name },
            { key: "amount", header: "مبلغ", render: (r) => <span dir="ltr">{formatMoney(r.amount)}</span> },
          ]}
          data={[
            ...(d?.revenues ?? []).map((r) => ({ id: `rev-${r.code}`, kind: "درآمد", ...r })),
            ...(d?.expenses ?? []).map((r) => ({ id: `exp-${r.code}`, kind: "هزینه", ...r })),
          ]}
          emptyMessage="داده‌ای در این بازه نیست."
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}

/* ─── تب ترازنامه ─── */
function BalanceSheetTab({ formatMoney }: { formatMoney: (n: number) => string }) {
  const { data, isLoading } = useBalanceSheet();
  if (isLoading) return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  const d: BalanceSheetData | undefined = data;
  const rows = [
    ...(d?.assets ?? []).map((r) => ({ id: `a-${r.code}`, group: "دارایی", ...r })),
    ...(d?.liabilities ?? []).map((r) => ({ id: `l-${r.code}`, group: "بدهی", ...r })),
    ...(d?.equity ?? []).map((r) => ({ id: `e-${r.code}`, group: "حقوق مالک", ...r })),
  ];
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard label="جمع دارایی" value={formatMoney(d?.total_assets ?? 0)} />
        <SummaryCard label="جمع بدهی" value={formatMoney(d?.total_liabilities ?? 0)} />
        <SummaryCard label="حقوق مالک + سود انباشته" value={formatMoney((d?.total_equity ?? 0))} />
        <SummaryCard
          label="معادله ترازنامه"
          value={d?.balanced ? "متوازن ✓" : "نامتوازن ✗"}
          tone={d?.balanced ? "green" : "red"}
        />
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`bs-${rows.length}`}>
        <DataTable
          columns={[
            { key: "code", header: "کد", render: (r) => <span dir="ltr">{r.code}</span> },
            { key: "group", header: "گروه", render: (r) => r.group },
            { key: "name", header: "حساب", render: (r) => r.name },
            { key: "amount", header: "مبلغ", render: (r) => <span dir="ltr">{formatMoney(r.amount)}</span> },
          ]}
          data={rows}
          emptyMessage="سندی ثبت نشده است."
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}

/* ─── تب دفتر کل ─── */
function GeneralLedgerTab({
  from,
  to,
  formatMoney,
}: {
  from: string;
  to: string;
  formatMoney: (n: number) => string;
}) {
  const [accountId, setAccountId] = useState<number | undefined>(undefined);
  const { data, isLoading } = useGeneralLedger(accountId, from || undefined, to || undefined);
  if (isLoading) return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  const rows: GeneralLedgerRow[] = data?.data ?? [];
  const accounts = Array.from(
    new Map(rows.map((r) => [r.account_id, r.account])).entries()
  );
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
        حساب
        <select
          value={accountId ?? ""}
          onChange={(e) => setAccountId(e.target.value ? Number(e.target.value) : undefined)}
          className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
        >
          <option value="">همه حساب‌ها</option>
          {accounts.map(([id, acc]) => (
            <option key={id} value={id}>
              {acc ? `${acc.code} — ${acc.name}` : id}
            </option>
          ))}
        </select>
      </label>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`gl-${rows.length}-${accountId ?? "all"}`}>
        <DataTable<GeneralLedgerRow>
          columns={[
            { key: "date", header: "تاریخ", render: (r) => <span dir="ltr">{r.entry_date}</span> },
            { key: "entry", header: "شماره سند", render: (r) => <span dir="ltr">{r.entry_number}</span> },
            { key: "account", header: "حساب", render: (r) => (r.account ? `${r.account.code} — ${r.account.name}` : r.account_id) },
            { key: "desc", header: "شرح", render: (r) => r.description ?? r.entry_description },
            { key: "debit", header: "بدهکار", render: (r) => <span dir="ltr">{r.debit ? formatMoney(r.debit) : "—"}</span> },
            { key: "credit", header: "بستانکار", render: (r) => <span dir="ltr">{r.credit ? formatMoney(r.credit) : "—"}</span> },
            { key: "balance", header: "مانده", render: (r) => <span dir="ltr">{formatMoney(r.running_balance)}</span> },
          ]}
          data={rows}
          emptyMessage="گردشی در این بازه نیست."
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}

/* ─── تب گردش نقد ─── */
function CashFlowTab({
  from,
  to,
  formatMoney,
}: {
  from: string;
  to: string;
  formatMoney: (n: number) => string;
}) {
  const { data, isLoading } = useCashFlow(from || undefined, to || undefined);
  if (isLoading) return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  const d: CashFlowData | undefined = data;
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <SummaryCard label="مانده ابتدای دوره" value={formatMoney(d?.opening_balance ?? 0)} />
        <SummaryCard label="ورودی نقد" value={formatMoney(d?.inflow ?? 0)} tone="green" />
        <SummaryCard label="خروجی نقد" value={formatMoney(d?.outflow ?? 0)} tone="red" />
        <SummaryCard label="تغییر خالص" value={formatMoney(d?.net_change ?? 0)} />
        <SummaryCard label="مانده پایان دوره" value={formatMoney(d?.closing_balance ?? 0)} />
      </div>
      <AdminListWithScrollbarRail snapOnMobile contentKey={`cf-${d?.transactions?.length ?? 0}`}>
        <DataTable
          columns={[
            { key: "date", header: "تاریخ", render: (r) => <span dir="ltr">{r.entry_date}</span> },
            { key: "entry", header: "شماره سند", render: (r) => <span dir="ltr">{r.entry_number}</span> },
            { key: "account", header: "حساب نقدی", render: (r) => (r.account ? `${r.account.code} — ${r.account.name}` : "—") },
            { key: "desc", header: "شرح سند", render: (r) => r.entry_description },
            { key: "in", header: "ورودی", render: (r) => <span dir="ltr">{r.debit ? formatMoney(r.debit) : "—"}</span> },
            { key: "out", header: "خروجی", render: (r) => <span dir="ltr">{r.credit ? formatMoney(r.credit) : "—"}</span> },
          ]}
          data={d?.transactions ?? []}
          emptyMessage="گردش نقدی در این بازه نیست."
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}

/**
 * پنل گزارش‌های حسابداری ادمین — فاز ۷ نقشه راه
 * تب‌ها: تراز آزمایشی / سود و زیان / ترازنامه / دفتر کل / گردش نقد + خروجی CSV
 */
export function AdminAccountingPanel() {
  useLocale();
  const { formatMoney } = useCurrency();
  const [tab, setTab] = useState<Tab>("trial");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadAccountingExport(
        tab === "trial" ? "trial-balance" : tab === "pl" ? "profit-loss" : tab === "bs" ? "trial-balance" : tab === "gl" ? "general-ledger" : "cash-flow",
        from || undefined,
        to || undefined
      );
    } catch {
      // خطا در دانلود
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          حسابداری
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          {tab !== "trial" && tab !== "bs" && (
            <>
              <DateField label="از" value={from} onChange={setFrom} />
              <DateField label="تا" value={to} onChange={setTo} />
            </>
          )}
          <Button
            className="!py-1.5 !px-3 !text-xs"
            disabled={exporting}
            onClick={handleExport}
          >
            {exporting ? "در حال تهیه…" : "خروجی CSV"}
          </Button>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap gap-1.5 rounded-xl bg-gray-100 p-1.5 dark:bg-zinc-800/60">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-dana-medium transition-colors ${
              tab === item.id
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-white"
                : "text-zinc-500 hover:text-zinc-700 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "trial" && <TrialBalanceTab formatMoney={formatMoney} />}
        {tab === "pl" && <ProfitLossTab from={from} to={to} formatMoney={formatMoney} />}
        {tab === "bs" && <BalanceSheetTab formatMoney={formatMoney} />}
        {tab === "gl" && <GeneralLedgerTab from={from} to={to} formatMoney={formatMoney} />}
        {tab === "cf" && <CashFlowTab from={from} to={to} formatMoney={formatMoney} />}
      </div>
    </div>
  );
}
