"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { normalizeNumberSeparators } from "@/lib/i18n/format";
import {
  useInventoryValuation,
  useStockMovements,
} from "@/hooks/queries/use-admin-finance";
import type { InventoryValuationRow, StockMovementRow } from "@/types/admin-accounting";

/**
 * پنل انبار — فاز ۳: ارزش‌گذاری موجودی (میانگین موزون) + گردش کالا
 */
export function AdminInventoryPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const [tab, setTab] = useState<"valuation" | "movements">("valuation");
  const [variationId, setVariationId] = useState<number | undefined>(undefined);

  const valuation = useInventoryValuation();
  const movements = useStockMovements(variationId);

  const rows: InventoryValuationRow[] = valuation.data?.data ?? [];
  const movementRows: StockMovementRow[] = movements.data?.data ?? [];

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          انبار
        </h2>
        <p className="text-xs font-dana text-zinc-500 dark:text-gray-400">
          ارزش کل: <span dir="ltr">{formatMoney(valuation.data?.meta.total_value ?? 0)}</span>
          {" "}تومان — {valuation.data?.meta.total_items ?? 0} قلم
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap gap-1.5 rounded-xl bg-gray-100 p-1.5 dark:bg-zinc-800/60">
        {(
          [
            { id: "valuation", label: "ارزش‌گذاری موجودی" },
            { id: "movements", label: "گردش کالا" },
          ] as const
        ).map((item) => (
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

      {tab === "valuation" ? (
        valuation.isLoading ? (
          <AdminLoadingState className="flex-1" />
        ) : (
          <AdminListWithScrollbarRail snapOnMobile contentKey={`inv-val-${rows.length}`}>
            <DataTable<InventoryValuationRow>
              columns={[
                { key: "product", header: "محصول", render: (r) => r.product_name ?? "—" },
                { key: "variation", header: "تنوع", render: (r) => r.variation_name ?? "—" },
                { key: "sku", header: "SKU", render: (r) => <span dir="ltr">{r.sku ?? "—"}</span> },
                { key: "qty", header: "موجودی", render: (r) => <span dir="ltr">{normalizeNumberSeparators(r.quantity.toLocaleString("fa-IR"))}</span> },
                { key: "cost", header: "بای واحد", render: (r) => <span dir="ltr">{formatMoney(r.unit_cost)}</span> },
                {
                  key: "source",
                  header: "روش",
                  render: (r) =>
                    r.cost_source === "weighted_average" ? "میانگین موزون" : "قیمت ثبت‌شده",
                },
                { key: "value", header: "ارزش کل", render: (r) => <span dir="ltr">{formatMoney(r.total_value)}</span> },
              ]}
              data={rows}
              emptyMessage="موجودی فعالی یافت نشد."
              wrapperClassName="rounded-none border-0"
              scrollable={false}
              stickyHeader
            />
          </AdminListWithScrollbarRail>
        )
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
            فیلتر تنوع (ID)
            <input
              type="number"
              dir="ltr"
              min={1}
              value={variationId ?? ""}
              onChange={(e) => setVariationId(e.target.value ? Number(e.target.value) : undefined)}
              placeholder="خالی = همه"
              className="w-32 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
          </label>
          {movements.isLoading ? (
            <AdminLoadingState className="flex-1" />
          ) : (
            <AdminListWithScrollbarRail snapOnMobile contentKey={`inv-mov-${movementRows.length}-${variationId ?? "all"}`}>
              <DataTable<StockMovementRow>
                columns={[
                  { key: "date", header: "زمان", render: (r) => formatDateTime(r.created_at) },
                  { key: "variation", header: "تنوع", render: (r) => `#${r.variation_id ?? "—"}` },
                  {
                    key: "change",
                    header: "تغییر",
                    render: (r) => (
                      <span
                        dir="ltr"
                        className={
                          r.change_amount > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : r.change_amount < 0
                              ? "text-red-600 dark:text-red-400"
                              : ""
                        }
                      >
                        {r.change_amount > 0 ? "+" : ""}
                        {normalizeNumberSeparators(r.change_amount.toLocaleString("fa-IR"))}
                      </span>
                    ),
                  },
                  { key: "new", header: "موجودی جدید", render: (r) => <span dir="ltr">{normalizeNumberSeparators(r.new_stock.toLocaleString("fa-IR"))}</span> },
                  { key: "reason", header: "علت", render: (r) => r.reason },
                  { key: "user", header: "کاربر", render: (r) => r.user ?? "سیستم" },
                ]}
                data={movementRows}
                emptyMessage="گردشی ثبت نشده است."
                wrapperClassName="rounded-none border-0"
                scrollable={false}
                stickyHeader
              />
            </AdminListWithScrollbarRail>
          )}
        </div>
      )}
    </div>
  );
}
