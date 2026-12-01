"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { downloadTaxExport } from "@/hooks/queries/use-admin-accounting";
import { useTaxReport } from "@/hooks/queries/use-admin-finance";
import { normalizeNumberSeparators } from "@/lib/i18n/format";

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
 * پنل مالیات — فاز ۵: گزارش مالیات فروش/برگشتی/تخفیف + خروجی اظهارنامه
 */
export function AdminTaxPanel() {
  const { formatMoney } = useCurrency();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  const { data, isLoading } = useTaxReport(from || undefined, to || undefined);

  const handleExport = async () => {
    setExporting(true);
    setError("");
    try {
      await downloadTaxExport(from || undefined, to || undefined);
    } catch {
      setError("خطا در تهیه خروجی اظهارنامه.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          مالیات
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
            از
            <input
              type="date"
              dir="ltr"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </label>
          <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
            تا
            <input
              type="date"
              dir="ltr"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </label>
          <Button
            className="!py-1.5 !px-3 !text-xs"
            disabled={exporting}
            onClick={handleExport}
          >
            {exporting ? "در حال تهیه…" : "خروجی اظهارنامه (CSV)"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : error ? (
        <p className="font-dana text-red-500">{error}</p>
      ) : (
        <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
          <Card label="تعداد فاکتور مشمول" value={normalizeNumberSeparators((data?.sales.count ?? 0).toLocaleString("fa-IR"))} />
          <Card label="مبنای فروش" value={formatMoney(data?.sales.base ?? 0)} />
          <Card label="مالیات فروش" value={formatMoney(data?.sales.tax ?? 0)} />
          <Card label="مالیات برگشتی" value={formatMoney(data?.refunds.tax ?? 0)} tone="red" />
          <Card label="تخفیف‌ها" value={formatMoney(data?.sales.discount ?? 0)} />
          <Card
            label="مالیات قابل پرداخت"
            value={formatMoney(data?.tax_payable ?? 0)}
            tone={(data?.tax_payable ?? 0) >= 0 ? "green" : "red"}
          />
          <Card label="فاکتورهای ابطال‌شده" value={normalizeNumberSeparators((data?.cancelled.count ?? 0).toLocaleString("fa-IR"))} />
          <Card label="مالیات ابطال‌شده" value={formatMoney(data?.cancelled.tax ?? 0)} />
          <Card label="تعداد مرجوعی" value={normalizeNumberSeparators((data?.refunds.count ?? 0).toLocaleString("fa-IR"))} />
        </div>
      )}

      <p className="shrink-0 text-[11px] font-dana text-zinc-400 dark:text-gray-500">
        مالیات برگشتی به نسبت نرخ مالیات سفارش مرجوع‌شده محاسبه می‌شود. خروجی اظهارنامه شامل
        فهرست کامل معاملات (شماره فاکتور، خریدار، کد ملی، مبالغ و مالیات) با فرمت CSV سازگار با
        اکسل است.
      </p>
    </div>
  );
}
