"use client";

import { useState } from "react";
import Link from "next/link";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { ADMIN_FINANCE_UI_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useCreateProforma,
  useProformaAction,
  useProformas,
} from "@/hooks/queries/use-admin-finance";
import {
  VariationItemPicker,
  type PickedItem,
} from "@/components/organisms/admin/VariationItemPicker";
import type { ProformaRow } from "@/types/admin-accounting";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  draft: { label: "پیش‌نویس", cls: "text-zinc-500" },
  sent: { label: "ارسال‌شده", cls: "text-blue-500" },
  approved: { label: "تأییدشده", cls: "text-emerald-600" },
  converted: { label: "تبدیل به سفارش", cls: "text-emerald-700" },
  cancelled: { label: "ابطال‌شده", cls: "text-red-500" },
};

/**
 * پنل پیش‌فاکتورها — فاز ۲: لیست، تبدیل به سفارش و ابطال
 */
export function AdminProformasPanel() {
  const { formatDateTime } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: rows = [], isLoading } = useProformas();
  const action = useProformaAction();
  const create = useCreateProforma();
  const [error, setError] = useState("");

  // فرم ایجاد پیش‌فاکتور
  const [formOpen, setFormOpen] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerNationalCode, setBuyerNationalCode] = useState("");
  const [picked, setPicked] = useState<PickedItem[]>([]);

  const submitCreate = () => {
    setError("");
    if (picked.length === 0) {
      setError("حداقل یک قلم لازم است.");
      return;
    }
    create.mutate(
      {
        buyer_name: buyerName || undefined,
        buyer_phone: buyerPhone || undefined,
        buyer_national_code: buyerNationalCode || undefined,
        items: picked.map((i) => ({
          product_variation_id: i.product_variation_id,
          quantity: i.quantity,
        })),
      },
      {
        onSuccess: () => {
          setPicked([]);
          setBuyerName("");
          setBuyerPhone("");
          setBuyerNationalCode("");
          setFormOpen(false);
        },
        onError: (e: Error) => setError(e.message),
      }
    );
  };

  const runAction = (id: number, act: "convert" | "cancel") => {
    setError("");
    action.mutate(
      { id, action: act },
      { onError: (e: Error) => setError(e.message) }
    );
  };

  const columns = [
    {
      key: "number",
      header: "شماره",
      render: (r: ProformaRow) => <span dir="ltr">{r.proforma_number}</span>,
    },
    {
      key: "buyer",
      header: "خریدار",
      render: (r: ProformaRow) =>
        r.buyer_name ??
        (r.user ? `${r.user.first_name ?? ""} ${r.user.last_name ?? ""}`.trim() : "—"),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r: ProformaRow) => {
        const s = STATUS_LABELS[r.status] ?? { label: r.status, cls: "" };
        return <span className={`text-xs font-dana-medium ${s.cls}`}>{s.label}</span>;
      },
    },
    {
      key: "amount",
      header: "مبلغ نهایی",
      render: (r: ProformaRow) => <span dir="ltr">{formatMoney(r.final_amount)}</span>,
    },
    {
      key: "tax",
      header: "مالیات",
      render: (r: ProformaRow) => (
        <span dir="ltr" className="text-xs">
          {formatMoney(r.tax_amount)} ({r.tax_rate}%)
        </span>
      ),
    },
    {
      key: "valid",
      header: "اعتبار تا",
      render: (r: ProformaRow) => (r.valid_until ? formatDateTime(r.valid_until) : "—"),
    },
    {
      key: "actions",
      header: "عملیات",
      render: (r: ProformaRow) => {
        if (r.status === "converted") {
          return (
            <Link
              href={`/admin/orders/${r.converted_order_id}`}
              className="text-xs text-blue-500 hover:underline"
            >
              مشاهده سفارش
            </Link>
          );
        }
        if (r.status === "cancelled") return "—";
        return (
          <div className="flex gap-2">
            <Button
              className="!py-1 !px-2 !text-xs"
              disabled={action.isPending}
              onClick={() => runAction(r.id, "convert")}
            >
              تبدیل به سفارش
            </Button>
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
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          پیش‌فاکتورها
        </h2>
        <Button
          className="!py-1.5 !px-3 !text-xs"
          onClick={() => setFormOpen((v) => !v)}
        >
          {formOpen ? "بستن فرم" : "پیش‌فاکتور جدید"}
        </Button>
      </div>

      {formOpen && (
        <div className="shrink-0 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
          <p className="mb-3 text-sm font-dana-medium text-zinc-700 dark:text-white">
            ایجاد پیش‌فاکتور جدید
          </p>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="نام خریدار"
                className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              <input
                type="text"
                dir="ltr"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                placeholder="موبایل خریدار"
                className="w-40 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
              <input
                type="text"
                dir="ltr"
                value={buyerNationalCode}
                onChange={(e) => setBuyerNationalCode(e.target.value)}
                placeholder="کد ملی (برای فاکتور رسمی)"
                className="w-44 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-zinc-600 dark:bg-zinc-900 dark:text-white"
              />
            </div>
            <VariationItemPicker items={picked} onChange={setPicked} />
            {error && <p className="text-xs font-dana text-red-500">{error}</p>}
            <div>
              <Button
                className="!py-1.5 !px-4 !text-xs"
                disabled={create.isPending}
                onClick={submitCreate}
              >
                {create.isPending ? "در حال ثبت…" : "ثبت پیش‌فاکتور"}
              </Button>
            </div>
          </div>
        </div>
      )}

      <p className="shrink-0 text-xs font-dana text-zinc-500 dark:text-gray-400">
        تبدیل پیش‌فاکتور به سفارش، snapshot اقلام را حفظ می‌کند
      </p>

      {error && <p className="shrink-0 text-xs font-dana text-red-500">{error}</p>}

      {isLoading ? (
        <p className="font-dana text-gray-500">در حال بارگذاری…</p>
      ) : (
        <AdminListWithScrollbarRail contentKey={`proformas-${rows.length}`}>
          <DataTable<ProformaRow>
            columns={columns}
            data={rows}
            emptyMessage="پیش‌فاکتوری ثبت نشده است."
            wrapperClassName="rounded-none border-0"
            scrollable={false}
            stickyHeader
          />
        </AdminListWithScrollbarRail>
      )}
    </div>
  );
}
