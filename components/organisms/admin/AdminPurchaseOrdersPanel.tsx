"use client";

import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  usePurchaseOrderAction,
  usePurchaseOrders,
} from "@/hooks/queries/use-admin-finance";
import type { PurchaseOrderRow } from "@/types/admin-accounting";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "text-zinc-500" },
  approved: { label: "تأییدشده", cls: "text-blue-500" },
  received: { label: "دریافت‌شده", cls: "text-emerald-600" },
  partial: { label: "دریافت جزئی", cls: "text-amber-500" },
  cancelled: { label: "ابطال‌شده", cls: "text-red-500" },
};

/**
 * پنل سفارشات خرید — فاز ۳: تأیید، رسید انبار و ابطال
 */
export function AdminPurchaseOrdersPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: rows = [], isLoading } = usePurchaseOrders();
  const action = usePurchaseOrderAction();
  const [error, setError] = useState("");

  const runAction = (id: number, act: "approve" | "receive" | "cancel") => {
    setError("");
    action.mutate(
      { id, action: act },
      { onError: (e: Error) => setError(e.message) }
    );
  };

  const columns = [
    {
      key: "number",
      header: "شماره خرید",
      render: (r: PurchaseOrderRow) => <span dir="ltr">{r.purchase_number}</span>,
    },
    {
      key: "supplier",
      header: "تأمین‌کننده",
      render: (r: PurchaseOrderRow) => r.supplier?.name ?? `#${r.supplier_id}`,
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r: PurchaseOrderRow) => {
        const s = STATUS_LABELS[r.status] ?? { label: r.status, cls: "" };
        return <span className={`text-xs font-dana-medium ${s.cls}`}>{s.label}</span>;
      },
    },
    {
      key: "amount",
      header: "مبلغ کل",
      render: (r: PurchaseOrderRow) => <span dir="ltr">{formatMoney(r.total_amount)}</span>,
    },
    {
      key: "ordered",
      header: "تاریخ سفارش",
      render: (r: PurchaseOrderRow) => (r.ordered_at ? formatDateTime(r.ordered_at) : "—"),
    },
    {
      key: "expected",
      header: "تحویل موردانتظار",
      render: (r: PurchaseOrderRow) => (r.expected_at ? formatDateTime(r.expected_at) : "—"),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: PurchaseOrderRow) => {
        if (r.status === "cancelled" || r.status === "received") return "—";
        return (
          <div className="flex flex-wrap gap-2">
            {r.status === "draft" && (
              <Button
                className="!py-1 !px-2 !text-xs"
                disabled={action.isPending}
                onClick={() => runAction(r.id, "approve")}
              >
                تأیید
              </Button>
            )}
            {(r.status === "approved" || r.status === "partial") && (
              <Button
                className="!py-1 !px-2 !text-xs"
                disabled={action.isPending}
                onClick={() => runAction(r.id, "receive")}
              >
                رسید انبار
              </Button>
            )}
            <Button
              variant="ghost"
              className="!py-1 !px-2 !text-xs !text-red-500"
              disabled={action.isPending}
              onClick={() => runAction(r.id, "cancel")}
            >
              ابطال
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className={ADMIN_SIDEBAR_MATCH_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          سفارشات خرید
        </h2>
        <p className="text-xs font-dana text-zinc-500 dark:text-gray-400">
          رسید انبار، موجودی را افزایش و سند «موجودی کالا / بدهی تأمین‌کننده» ثبت می‌کند
        </p>
      </div>

      {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

      {isLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`pos-${rows.length}`}>
          <DataTable<PurchaseOrderRow>
            columns={columns}
            data={rows}
            emptyMessage="سفارش خریدی ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
