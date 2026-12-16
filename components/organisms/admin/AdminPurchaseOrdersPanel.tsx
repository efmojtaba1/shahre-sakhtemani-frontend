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
  useCreatePurchaseOrder,
  usePurchaseOrderAction,
  usePurchaseOrders,
} from "@/hooks/queries/use-admin-finance";
import { useAdminSuppliers } from "@/hooks/queries/use-admin-suppliers";
import { useAdminProduct } from "@/hooks/queries/use-admin-products";
import {
  VariationItemPicker,
  type PickedItem,
} from "@/components/organisms/admin/VariationItemPicker";
import type { PurchaseOrderRow } from "@/types/admin-accounting";
import { SelectMenu } from "@/components/molecules/SelectMenu";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "text-zinc-500" },
  approved: { label: "تأییدشده", cls: "text-blue-500" },
  received: { label: "دریافت‌شده", cls: "text-emerald-600" },
  partial: { label: "دریافت جزئی", cls: "text-amber-700 dark:text-amber-400" },
  cancelled: { label: "ابطال‌شده", cls: "text-red-500" },
};

/**
 * پنل سفارشات خرید — فاز ۳: تأیید، رسید انبار و ابطال
 *
 * `initialProductId` از لینک پنل محصولات (`/admin/purchase-orders?product=ID`)
 * می‌آید و سبد اقلام را با تنوع‌های همان محصول از قبل پر می‌کند.
 */
export function AdminPurchaseOrdersPanel({
  initialProductId,
}: {
  initialProductId?: number;
} = {}) {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: rows = [], isLoading } = usePurchaseOrders();
  const action = usePurchaseOrderAction();
  const create = useCreatePurchaseOrder();
  const { data: suppliers = [] } = useAdminSuppliers();
  const [error, setError] = useState("");

  // فرم ایجاد سفارش خرید
  const [formOpen, setFormOpen] = useState(Boolean(initialProductId));
  const [supplierId, setSupplierId] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [picked, setPicked] = useState<PickedItem[]>([]);

  // prefill سبد از محصول انتخاب‌شده در پنل محصولات
  const { data: prefillProduct } = useAdminProduct(
    initialProductId ? String(initialProductId) : ""
  );
  const [prefillApplied, setPrefillApplied] = useState(false);
  if (!prefillApplied && prefillProduct) {
    setPrefillApplied(true);
    const rows: PickedItem[] = (
      (prefillProduct.variations ?? []) as Array<Record<string, unknown>>
    )
      .slice(0, 30)
      .map((v) => {
        const attrs = Array.isArray(v.attributes)
          ? (v.attributes as Array<{ value?: string | null }>)
              .map((a) => a.value)
              .filter(Boolean)
              .join(" / ")
          : "";
        return {
          product_variation_id: Number(v.id),
          label: `${prefillProduct.name}${attrs ? ` — ${attrs}` : ""}`,
          quantity: 1,
          unit_price: Number(v.final_price ?? v.price ?? 0) || 0,
        };
      })
      .filter((r) => Number.isInteger(r.product_variation_id) && r.product_variation_id > 0);
    if (rows.length && picked.length === 0) setPicked(rows);
  }

  const submitCreate = () => {
    setError("");
    const sid = Number(supplierId);
    if (!Number.isInteger(sid) || sid < 1) {
      setError("تأمین‌کننده را انتخاب کنید.");
      return;
    }
    if (picked.length === 0 || picked.some((i) => i.unit_price <= 0)) {
      setError("حداقل یک قلم با بهای واحد مثبت لازم است.");
      return;
    }
    create.mutate(
      {
        supplier_id: sid,
        expected_at: expectedAt || undefined,
        items: picked.map((i) => ({
          product_variation_id: i.product_variation_id,
          quantity: i.quantity,
          unit_cost: i.unit_price,
        })),
      },
      {
        onSuccess: () => {
          setPicked([]);
          setSupplierId("");
          setExpectedAt("");
          setFormOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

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
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          سفارشات خرید
        </h2>
        <Button
          className="!py-1.5 !px-3 !text-xs"
          onClick={() => setFormOpen((v) => !v)}
        >
          {formOpen ? "بستن فرم" : "سفارش خرید جدید"}
        </Button>
      </div>

      {formOpen && (
        <div className="flex min-h-0 shrink-0 flex-col overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 px-4 py-2.5 dark:border-zinc-700">
            <p className="text-sm font-dana-medium text-zinc-700 dark:text-white">
              ثبت سفارش خرید جدید
            </p>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-gray-100 hover:text-zinc-600 dark:hover:bg-zinc-700 dark:hover:text-white"
              aria-label="بستن فرم"
            >
              ✕
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
            <div className="flex flex-wrap gap-3">
              <SelectMenu
                value={supplierId}
                onChange={setSupplierId}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
                options={[
                  { value: "", label: "انتخاب تأمین‌کننده…" },
                  ...suppliers.map(
                    (s: { id: number; name?: string; shop_name?: string }) => ({
                      value: String(s.id),
                      label: s.name ?? s.shop_name ?? `#${s.id}`,
                    })
                  ),
                ]}
              />
              <label className="flex items-center gap-2 text-xs font-dana text-zinc-600 dark:text-gray-300">
                تحویل موردانتظار
                <input
                  type="date"
                  dir="ltr"
                  value={expectedAt}
                  onChange={(e) => setExpectedAt(e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
                />
              </label>
            </div>

            <VariationItemPicker items={picked} onChange={setPicked} />

            {error && <p className="text-xs font-dana text-red-500">{error}</p>}
          </div>

          {/* نوار پایین سبد — مثل نوار پرداخت صندوق فروش */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-2.5 dark:border-zinc-700">
            <span className="text-xs text-zinc-500 dark:text-gray-400">
              مبلغ کل:{" "}
              <span className="tabular-nums text-zinc-800 dark:text-white">
                {formatMoney(
                  picked.reduce((sum, i) => sum + i.quantity * i.unit_price, 0)
                )}
              </span>
            </span>
            <Button
              className="!py-1.5 !px-4 !text-xs"
              disabled={create.isPending}
              onClick={submitCreate}
            >
              {create.isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : "ثبت سفارش خرید"}
            </Button>
          </div>
        </div>
      )}

      <p className="shrink-0 text-xs font-dana text-zinc-500 dark:text-gray-400">
        رسید انبار، موجودی را افزایش و سند «موجودی کالا / بدهی تأمین‌کننده» ثبت می‌کند
      </p>

      {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

      {isLoading ? (
        <AdminLoadingState className="flex-1" />
      ) : (
        <AdminListWithScrollbarRail snapOnMobile contentKey={`pos-${rows.length}`}>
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
