"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useAdjustStockCount,
  useCreateStockCount,
  useStockCounts,
} from "@/hooks/queries/use-admin-finance";
import type { StockCountItemRow, StockCountRow } from "@/types/admin-accounting";

/**
 * پنل انبارگردانی — فاز ۳: ثبت شمارش، مغایرت کسری/اضافه و اعمال اصلاح
 */
export function AdminStockCountsPanel() {
  const { formatDateTime } = useLocale();
  const { data: counts = [], isLoading } = useStockCounts();
  const createCount = useCreateStockCount();
  const adjustCount = useAdjustStockCount();

  // فرم ثبت شمارش جدید
  const [note, setNote] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [formError, setFormError] = useState("");

  const submitCount = () => {
    setFormError("");
    // فرمت هر خط: variation_id,counted_quantity
    const items: { variation_id: number; counted_quantity: number }[] = [];
    for (const line of itemsText.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const [idStr, qtyStr] = trimmed.split(/[,\t،]/).map((s) => s.trim());
      const id = Number(idStr);
      const qty = Number(qtyStr);
      if (!Number.isInteger(id) || id < 1 || !Number.isInteger(qty) || qty < 0) {
        setFormError(`خط فرمت: «${trimmed}» — هر خط باید «شناسه تنوع، تعداد شمارش‌شده» باشد.`);
        return;
      }
      items.push({ variation_id: id, counted_quantity: qty });
    }
    if (items.length === 0) {
      setFormError("حداقل یک خط شمارش لازم است.");
      return;
    }
    createCount.mutate(
      { note: note || undefined, items },
      {
        onSuccess: () => {
          setNote("");
          setItemsText("");
        },
        onError: (e: Error) => setFormError(e.message),
      }
    );
  };

  const columns = [
    {
      key: "id",
      header: "شناسه",
      render: (r: StockCountRow) => <span dir="ltr">#{r.id}</span>,
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r: StockCountRow) =>
        r.status === "adjusted" ? (
          <span className="text-emerald-600 dark:text-emerald-400">اعمال‌شده</span>
        ) : (
          <span className="text-amber-700 dark:text-amber-400">پیش‌نویس</span>
        ),
    },
    {
      key: "items",
      header: "اقلام",
      render: (r: StockCountRow) => {
        const items: StockCountItemRow[] = r.items ?? [];
        const shortage = items.filter((i) => i.variance < 0).length;
        const surplus = items.filter((i) => i.variance > 0).length;
        return (
          <span className="text-xs">
            {r.items_count ?? items.length} قلم
            {shortage > 0 && <span className="text-red-500"> ({shortage} کسری)</span>}
            {surplus > 0 && <span className="text-emerald-500"> ({surplus} اضافه)</span>}
          </span>
        );
      },
    },
    { key: "note", header: "یادداشت", render: (r: StockCountRow) => r.note ?? "—" },
    {
      key: "date",
      header: "زمان ثبت",
      render: (r: StockCountRow) => formatDateTime(r.adjusted_at ?? (r as { created_at?: string }).created_at ?? ""),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: StockCountRow) =>
        r.status === "draft" ? (
          <Button
            className="!py-1 !px-2 !text-xs"
            disabled={adjustCount.isPending}
            onClick={() =>
              adjustCount.mutate(
                { id: r.id, reason: "اعمال از پنل ادمین" },
                { onError: (e: Error) => setFormError(e.message) }
              )
            }
          >
            اعمال مغایرت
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
          انبارگردانی
        </h2>
        <p className="text-xs font-dana text-zinc-500 dark:text-gray-400">
          شمارش واقعی انبار، محاسبه مغایرت و اصلاح موجودی با سند حسابداری
        </p>
      </div>

      {/* فرم ثبت شمارش */}
      <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
        <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
          ثبت شمارش جدید
        </p>
        <div className="flex flex-col gap-3">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="یادداشت (اختیاری) — مثلاً شمارش پایان فصل"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          />
          <textarea
            value={itemsText}
            onChange={(e) => setItemsText(e.target.value)}
            dir="ltr"
            rows={4}
            placeholder={"variation_id,counted_quantity\n1234,8\n1235,20"}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
          />
          {formError && (
            <p className="text-xs font-dana text-red-500">{formError}</p>
          )}
          <div>
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={createCount.isPending}
              onClick={submitCount}
            >
              {createCount.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت شمارش"}
            </Button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail snapOnMobile contentKey={`sc-${counts.length}`}>
          <DataTable<StockCountRow>
            columns={columns}
            data={counts}
            emptyMessage="انبارگردانی ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
