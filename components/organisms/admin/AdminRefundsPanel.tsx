"use client";

import { useState } from "react";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { ADMIN_FINANCE_UI_CLASS } from "@/lib/admin-panel-layout";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useCreateRefund,
  useOrderItemsForRefund,
  useRefunds,
  type RefundRow,
} from "@/hooks/queries/use-admin-finance";

/**
 * پنل مرجوعی سفارش — فاز ۲: ثبت مرجوعی قلم‌به‌قلم با برگشت موجودی و سند حسابداری
 */
export function AdminRefundsPanel({ orderNumber }: { orderNumber: string }) {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: refunds = [], isLoading } = useRefunds(orderNumber);
  const { data: items = [] } = useOrderItemsForRefund(orderNumber);
  const create = useCreateRefund(orderNumber);

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [error, setError] = useState("");

  const submit = () => {
    setError("");
    const payload = Object.entries(quantities)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => ({ order_item_id: Number(itemId), quantity: qty }));
    if (payload.length === 0) {
      setError("حداقل یک قلم با تعداد مثبت انتخاب کنید.");
      return;
    }
    create.mutate(
      { reason: reason || undefined, items: payload },
      {
        onSuccess: () => {
          setQuantities({});
          setReason("");
          setOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const columns = [
    {
      key: "id",
      header: "شناسه",
      render: (r: RefundRow) => <span dir="ltr">#{r.id}</span>,
    },
    {
      key: "amount",
      header: "مبلغ برگشتی",
      render: (r: RefundRow) => <span dir="ltr">{formatMoney(Number(r.amount))}</span>,
    },
    {
      key: "items",
      header: "اقلام",
      render: (r: RefundRow) => (
        <span className="text-xs">
          {(r.items ?? []).map((i) => `#${i.order_item_id}×${i.quantity}`).join("، ") || "—"}
        </span>
      ),
    },
    { key: "reason", header: "علت", render: (r: RefundRow) => r.reason ?? "—" },
    {
      key: "date",
      header: "زمان",
      render: (r: RefundRow) => formatDateTime(r.created_at),
    },
  ];

  return (
    <div className={`flex flex-col gap-3 ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-dana-medium text-zinc-700 dark:text-white">
          مرجوعی‌ها (Refunds)
        </h3>
        <Button className="!py-1 !px-3 !text-xs" onClick={() => setOpen((v) => !v)}>
          {open ? "بستن فرم" : "ثبت مرجوعی"}
        </Button>
      </div>

      {open && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="mb-3 text-xs font-dana text-zinc-500 dark:text-gray-400">
            تعداد مرجوعی هر قلم را وارد کنید (۰ = بدون مرجوعی). موجودی انبار برگشت داده
            می‌شود و سند حسابداری ثبت می‌گردد.
          </p>
          <div className="flex flex-col gap-2">
            {items.length === 0 && (
              <p className="text-xs font-dana text-zinc-400">قلمی برای این سفارش یافت نشد.</p>
            )}
            {items.map((item) => (
              <label
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2 text-xs dark:bg-zinc-900"
              >
                <span className="font-dana text-zinc-700 dark:text-white">
                  {item.name}
                  {item.variation_name ? ` — ${item.variation_name}` : ""}{" "}
                  <span className="text-zinc-400">
                    (موجود در سفارش: {item.quantity.toLocaleString("fa-IR")} ×{" "}
                    {formatMoney(item.unit_price)})
                  </span>
                </span>
                <input
                  type="number"
                  dir="ltr"
                  min={0}
                  max={item.quantity}
                  value={quantities[item.id] ?? 0}
                  onChange={(e) =>
                    setQuantities((prev) => ({
                      ...prev,
                      [item.id]: Math.min(Number(e.target.value) || 0, item.quantity),
                    }))
                  }
                  className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center dark:border-zinc-600 dark:bg-zinc-800 dark:text-white"
                />
              </label>
            ))}
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="علت مرجوعی (اختیاری)"
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
            />
            {error && <p className="text-xs font-dana text-red-500">{error}</p>}
            <div>
              <Button
                className="!py-1.5 !px-4 !text-xs"
                disabled={create.isPending || items.length === 0}
                onClick={submit}
              >
                {create.isPending ? "در حال ثبت…" : "ثبت مرجوعی"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="font-dana text-sm text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`refunds-${refunds.length}-${orderNumber}`}>
          <DataTable<RefundRow>
            columns={columns}
            data={refunds}
            emptyMessage="مرجوعی برای این سفارش ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
