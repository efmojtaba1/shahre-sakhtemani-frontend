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
  downloadAccountingExport,
  useAccounts,
  useBalanceSheet,
  useCashFlow,
  useCreateAccount,
  useCreateJournalEntry,
  useGeneralLedger,
  useProfitLoss,
  useTrialBalance,
  type AccountRow,
} from "@/hooks/queries/use-admin-accounting";
import type {
  BalanceSheetData,
  CashFlowData,
  GeneralLedgerRow,
  ProfitLossData,
  TrialBalanceRow,
} from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";

type Tab = "trial" | "pl" | "bs" | "gl" | "cf" | "acc" | "je";

const TABS: { id: Tab; label: string }[] = [
  { id: "trial", label: "تراز آزمایشی" },
  { id: "pl", label: "سود و زیان" },
  { id: "bs", label: "ترازنامه" },
  { id: "gl", label: "دفتر کل" },
  { id: "cf", label: "گردش نقد" },
  { id: "acc", label: "حساب‌ها" },
  { id: "je", label: "سند روزنامه" },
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
  if (isLoading) return <AdminLoadingState className="flex-1" />;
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
  if (isLoading) return <AdminLoadingState className="flex-1" />;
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
  if (isLoading) return <AdminLoadingState className="flex-1" />;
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
  if (isLoading) return <AdminLoadingState className="flex-1" />;
  const rows: GeneralLedgerRow[] = data?.data ?? [];
  const accounts = Array.from(
    new Map(rows.map((r) => [r.account_id, r.account])).entries()
  );
  return (
    <div className="flex min-h-0 flex-col gap-3">
      <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
        حساب
        <SelectMenu
          value={accountId != null ? String(accountId) : ""}
          onChange={(next) => setAccountId(next ? Number(next) : undefined)}
          ariaLabel="همه حساب‌ها"
          className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
          options={[
            { value: "", label: "همه حساب‌ها" },
            ...accounts.map(([id, acc]) => ({
              value: String(id),
              label: acc ? `${acc.code} — ${acc.name}` : String(id),
            })),
          ]}
        />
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
  if (isLoading) return <AdminLoadingState className="flex-1" />;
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


/* ─── حساب‌ها ─── */

const FIELD_CLS =
  "h-9 rounded-lg border border-gray-200 bg-white px-2 text-xs text-zinc-700 outline-none focus:border-orange-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white";

function flattenAccounts(rows: AccountRow[], depth = 0): { account: AccountRow; depth: number }[] {
  return rows.flatMap((r) => [{ account: r, depth }, ...flattenAccounts(r.children ?? [], depth + 1)]);
}

function AccountsTab() {
  const { data: accounts = [], isLoading } = useAccounts();
  const create = useCreateAccount();
  const [form, setForm] = useState({ code: "", name: "", type: "asset", parentId: "" });
  const rows = flattenAccounts(accounts);

  const submit = () => {
    if (!form.code.trim() || !form.name.trim()) return;
    create.mutate(
      {
        code: form.code.trim(),
        name: form.name.trim(),
        type: form.type,
        parent_id: form.parentId ? Number(form.parentId) : null,
      },
      { onSuccess: () => setForm({ code: "", name: "", type: "asset", parentId: "" }) }
    );
  };

  return (
    <div className="space-y-3 overflow-y-auto pb-4">
      <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-800">
        <p className="mb-2 text-xs font-dana-medium text-zinc-600 dark:text-gray-300">ایجاد حساب</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <input
            placeholder="کد حساب *"
            dir="ltr"
            value={form.code}
            onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
            className={FIELD_CLS}
          />
          <input
            placeholder="نام حساب *"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            className={FIELD_CLS}
          />
          <SelectMenu
            value={form.type}
            onChange={(next) => setForm((f) => ({ ...f, type: next }))}
            className={FIELD_CLS}
            options={Object.entries(ACCOUNT_TYPE_LABELS).map(([v, l]) => ({
              value: v,
              label: l,
            }))}
          />
          <SelectMenu
            value={form.parentId}
            onChange={(next) => setForm((f) => ({ ...f, parentId: next }))}
            className={FIELD_CLS}
            options={[
              { value: "", label: "بدون حساب والد" },
              ...rows.map(({ account, depth }) => ({
                value: String(account.id),
                label: `${"— ".repeat(depth)}${account.code} · ${account.name}`,
              })),
            ]}
          />
          <Button className="!py-1.5 !text-xs" disabled={create.isPending} onClick={submit}>
            {create.isPending ? "…" : "ثبت حساب"}
          </Button>
        </div>
        {create.isError && <p className="mt-2 text-[11px] text-red-500">ثبت حساب انجام نشد</p>}
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        {isLoading ? (
          <div className="h-16 animate-pulse bg-gray-100 dark:bg-zinc-700" />
        ) : rows.length === 0 ? (
          <p className="p-4 text-center text-xs text-zinc-500">حسابی تعریف نشده</p>
        ) : (
          <table className="w-full text-right text-xs">
            <thead className="bg-gray-50 text-zinc-500 dark:bg-zinc-900/40">
              <tr>
                <th className="px-3 py-2 font-normal">کد</th>
                <th className="px-3 py-2 font-normal">نام</th>
                <th className="px-3 py-2 font-normal">نوع</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-zinc-700">
              {rows.map(({ account, depth }) => (
                <tr key={account.id}>
                  <td className="px-3 py-2 font-mono text-[11px]" dir="ltr">
                    {account.code}
                  </td>
                  <td className="px-3 py-2" style={{ paddingInlineStart: 12 + depth * 16 }}>
                    {account.name}
                  </td>
                  <td className="px-3 py-2 text-zinc-500">
                    {ACCOUNT_TYPE_LABELS[account.type] ?? account.type}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/* ─── سند دفتر روزنامه ─── */

interface LineDraft {
  accountId: string;
  debit: string;
  credit: string;
  description: string;
}

const emptyLine = (): LineDraft => ({ accountId: "", debit: "", credit: "", description: "" });

function JournalEntryTab() {
  const { data: accounts = [] } = useAccounts();
  const create = useCreateJournalEntry();
  const rows = flattenAccounts(accounts);
  const [entryNumber, setEntryNumber] = useState("");
  const [entryDate, setEntryDate] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([emptyLine(), emptyLine()]);

  const setLine = (idx: number, patch: Partial<LineDraft>) =>
    setLines((ls) => ls.map((l, i) => (i === idx ? { ...l, ...patch } : l)));

  const totalDebit = lines.reduce((sum, l) => sum + Number(l.debit || 0), 0);
  const totalCredit = lines.reduce((sum, l) => sum + Number(l.credit || 0), 0);
  const linesValid = lines.every(
    (l) => l.accountId && (Number(l.debit || 0) > 0) !== (Number(l.credit || 0) > 0)
  );
  const balanced = totalDebit > 0 && totalDebit === totalCredit;
  const valid = description.trim().length > 2 && linesValid && balanced;

  const submit = () => {
    if (!valid) return;
    create.mutate(
      {
        entry_number: entryNumber.trim() || undefined,
        entry_date: entryDate || undefined,
        description: description.trim(),
        lines: lines.map((l) => ({
          account_id: Number(l.accountId),
          debit: Number(l.debit || 0),
          credit: Number(l.credit || 0),
          description: l.description.trim() || undefined,
        })),
      },
      {
        onSuccess: () => {
          setLines([emptyLine(), emptyLine()]);
          setDescription("");
          setEntryNumber("");
        },
      }
    );
  };

  const inputCls =
    "h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs text-zinc-700 outline-none focus:border-orange-400 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white";

  return (
    <div className="space-y-3 overflow-y-auto pb-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <input placeholder="شماره سند (اختیاری)" dir="ltr" value={entryNumber} onChange={(e) => setEntryNumber(e.target.value)} className={inputCls} />
        <input type="date" dir="ltr" value={entryDate} onChange={(e) => setEntryDate(e.target.value)} className={inputCls} />
        <input placeholder="شرح سند *" value={description} onChange={(e) => setDescription(e.target.value)} className={inputCls} />
      </div>

      <div className="space-y-2">
        {lines.map((l, idx) => (
          <div key={idx} className="grid gap-2 rounded-xl border border-gray-200 bg-white p-2 sm:grid-cols-[2fr_1fr_1fr_2fr_auto] dark:border-zinc-700 dark:bg-zinc-800">
            <SelectMenu
              value={l.accountId}
              onChange={(next) => setLine(idx, { accountId: next })}
              className={inputCls}
              ariaLabel="انتخاب حساب"
              options={[
                { value: "", label: "انتخاب حساب *" },
                ...rows.map(({ account, depth }) => ({
                  value: String(account.id),
                  label: `${"— ".repeat(depth)}${account.code} · ${account.name}`,
                })),
              ]}
            />
            <input
              placeholder="بدهکار"
              inputMode="numeric"
              dir="ltr"
              value={l.debit}
              onChange={(e) => setLine(idx, { debit: e.target.value, credit: "" })}
              className={inputCls}
            />
            <input
              placeholder="بستانکار"
              inputMode="numeric"
              dir="ltr"
              value={l.credit}
              onChange={(e) => setLine(idx, { credit: e.target.value, debit: "" })}
              className={inputCls}
            />
            <input
              placeholder="شرح ردیف"
              value={l.description}
              onChange={(e) => setLine(idx, { description: e.target.value })}
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => setLines((ls) => (ls.length > 2 ? ls.filter((_, i) => i !== idx) : ls))}
              className="rounded-lg px-2 text-xs text-red-500 hover:bg-red-50 disabled:opacity-40 dark:hover:bg-red-500/10"
              disabled={lines.length <= 2}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button className="!py-1.5 !text-xs" onClick={() => setLines((ls) => [...ls, emptyLine()])}>
          + ردیف
        </Button>
        <div className="flex items-center gap-3 text-xs">
          <span className={totalDebit === totalCredit && totalDebit > 0 ? "text-emerald-600" : "text-red-500"}>
            بدهکار: {totalDebit.toLocaleString("en-US")}
          </span>
          <span className={totalDebit === totalCredit && totalDebit > 0 ? "text-emerald-600" : "text-red-500"}>
            بستانکار: {totalCredit.toLocaleString("en-US")}
          </span>
          <Button className="!py-1.5 !text-xs" disabled={!valid || create.isPending} onClick={submit}>
            {create.isPending ? "…" : "ثبت سند"}
          </Button>
        </div>
      </div>
      {create.isError && <p className="text-[11px] text-red-500">ثبت سند انجام نشد — ردیف‌ها و مانده را بررسی کنید</p>}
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
          {(tab === "pl" || tab === "gl" || tab === "cf") && (
            <>
              <DateField label="از" value={from} onChange={setFrom} />
              <DateField label="تا" value={to} onChange={setTo} />
            </>
          )}
          {tab !== "acc" && tab !== "je" && (
            <Button
              className="!py-1.5 !px-3 !text-xs"
              disabled={exporting}
              onClick={handleExport}
            >
              {exporting ? "در حال تهیه…" : "خروجی CSV"}
            </Button>
          )}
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
        {tab === "acc" && <AccountsTab />}
        {tab === "je" && <JournalEntryTab />}
      </div>
    </div>
  );
}
