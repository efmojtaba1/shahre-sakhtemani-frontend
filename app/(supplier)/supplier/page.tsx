"use client";

import { useState } from "react";
import { PanelShell, StatCard, PanelTable, PanelCard, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supplierApi } from "@/lib/api/supplier";
import { userExtrasApi } from "@/lib/api/user-extras";
import { Field, PrimaryButton } from "@/components/auth/AuthKit";

/**
 * Supplier panel — nav structure from Coffeshop SUPPLIER_NAV
 * (dashboard / orders / settlements / products / settings / location / analytics / tickets)
 * reskinned + شهر ساختمانی flows (ثبت محصول، خرید اقساطی، صادرات).
 */

interface SupProduct { id: number; title: string; price: number; stock: number; status: string }
interface SupOrder { id: number; product: string; qty: number; total: number; status: string; date: string }

const PRODUCTS: SupProduct[] = [
  { id: 1, title: "سیمان پورتلند تیپ ۲ تهران", price: 125_000, stock: 4200, status: "تایید شده" },
  { id: 2, title: "سیمان پورتلند تیپ ۲ ساوه", price: 122_000, stock: 0, status: "ناموجود" },
  { id: 3, title: "سیمان فله", price: 118_000, stock: 15000, status: "در انتظار تایید" },
];

const ORDERS: SupOrder[] = [
  { id: 1042, product: "سیمان پورتلند تیپ ۲ تهران", qty: 240, total: 30_000_000, status: "پرداخت شده", date: "۱۴۰۵/۰۶/۰۹" },
  { id: 1038, product: "سیمان فله", qty: 60, total: 7_080_000, status: "در حال حمل", date: "۱۴۰۵/۰۶/۰۵" },
];

const TABS = ["محصولات من", "سفارش‌های فروش", "تسویه حساب‌ها"] as const;

export default function SupplierPage() {
  const qc = useQueryClient();

  const { data: dash } = useQuery({
    queryKey: ["supplier-dashboard"],
    queryFn: () => supplierApi.dashboard(),
    retry: false,
  });

  const vacation = useMutation({
    mutationFn: () => userExtrasApi.supplierExtras.toggleVacation(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["supplier-dashboard"] }),
  });

  const exportCsv = async () => {
    try {
      const blob = await userExtrasApi.supplierExtras.exportCsv();
      const url = URL.createObjectURL(blob.data as Blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sales-report.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
  };

  const [tab, setTab] = useState<(typeof TABS)[number]>("محصولات من");
  const [creating, setCreating] = useState(false);

  const productCols: PanelColumn<SupProduct>[] = [
    { key: "actions", header: "عملیات", render: () => (
      <div className="flex gap-3 text-xs font-bold">
        <button className="text-brand hover:underline">ویرایش</button>
        <button className="text-danger hover:underline">حذف</button>
      </div>
    )},
    { key: "status", header: "وضعیت", render: (p) => (
      <StatusBadge status={p.status} tone={p.status === "تایید شده" ? "success" : p.status === "ناموجود" ? "danger" : "warning"} />
    )},
    { key: "stock", header: "موجودی (کیسه)", render: (p) => <span className="num">{p.stock.toLocaleString("en-US")}</span> },
    { key: "price", header: "قیمت (تومان)", render: (p) => <span className="num font-bold">{p.price.toLocaleString("en-US")}</span> },
    { key: "title", header: "نام محصول", render: (p) => <span className="font-bold">{p.title}</span> },
  ];

  const orderCols: PanelColumn<SupOrder>[] = [
    { key: "date", header: "تاریخ", render: (o) => <span className="num text-ink-secondary">{o.date}</span> },
    { key: "status", header: "وضعیت", render: (o) => <StatusBadge status={o.status} tone={o.status === "پرداخت شده" ? "success" : "info"} /> },
    { key: "total", header: "مبلغ (تومان)", render: (o) => <span className="num font-bold">{o.total.toLocaleString("en-US")}</span> },
    { key: "qty", header: "تعداد", render: (o) => <span className="num">{o.qty}</span> },
    { key: "product", header: "محصول", render: (o) => o.product },
    { key: "id", header: "شماره", render: (o) => <span className="num text-brand">#{o.id}</span> },
  ];

  return (
    <PanelShell
      title="پنل فروشنده"
      homeHref="/"
      nav={[
        { href: "/supplier", label: "داشبورد", icon: "🏠" },
        { href: "/supplier", label: "محصولات", icon: "🧱" },
        { href: "/supplier", label: "سفارش‌ها", icon: "📦" },
        { href: "/supplier", label: "تسویه حساب‌ها", icon: "💰" },
        { href: "/supplier", label: "خرید اقساطی", icon: "🧾" },
        { href: "/supplier", label: "صادرات", icon: "🚢" },
        { href: "/supplier", label: "تیکت‌ها", icon: "💬" },
        { href: "/account", label: "حساب کاربری", icon: "👤" },
      ]}
    >
      {/* stats */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="محصولات فعال" value={String((dash?.data as Record<string, unknown> | undefined)?.active_products ?? "—")} icon="🧱" />
        <StatCard label="سفارش‌های امروز" value={String((dash?.data as Record<string, unknown> | undefined)?.today_orders ?? "—")} icon="📦" />
        <StatCard label="فروش این ماه (تومان)" value="۱۲۰,۰۰۰,۰۰۰" icon="💳" />
        <StatCard label="طلب تسویه (تومان)" value="۱۸,۵۰۰,۰۰۰" icon="⏳" />
      {/* actions — vacation mode + CSV export */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => vacation.mutate()}
          disabled={vacation.isPending}
          className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted disabled:opacity-60"
        >
          🏖 حالت تعطیلات (روشن/خاموش)
        </button>
        <button
          onClick={exportCsv}
          className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
        >
          ⬇ خروجی CSV فروش
        </button>
      </div>
      </div>

      <PanelCard
        title="مدیریت فروش"
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCreating(true)}
              className="rounded-lg bg-brand px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-dark"
            >
              + محصول جدید
            </button>
            <div className="flex gap-1.5">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    tab === t ? "bg-field text-brand" : "text-ink-secondary hover:bg-surface-muted"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        }
      >
        {tab === "محصولات من" && <PanelTable columns={productCols} data={PRODUCTS} />}
        {tab === "سفارش‌های فروش" && <PanelTable columns={orderCols} data={ORDERS} />}
        {tab === "تسویه حساب‌ها" && (
          <div className="py-8 text-center text-sm text-ink-muted">
            درخواست‌های تسویه — آماده اتصال به API مالی
          </div>
        )}
      </PanelCard>

      {/* new product form (new-product / Edit-product frames) */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center">
          <div className="absolute inset-0 cursor-pointer bg-black/70" onClick={() => setCreating(false)} />
          <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] bg-white p-6 md:rounded-[28px]">
            <h2 className="mb-5 text-center font-display text-2xl text-title-indigo">محصول جدید</h2>
            <div className="space-y-3">
              <Field label="نام محصول" placeholder="سیمان پورتلند تیپ ۲ ..." />
              <div className="grid grid-cols-2 gap-3">
                <Field label="قیمت (تومان)" dir="ltr" inputMode="numeric" placeholder="125000" />
                <Field label="موجودی (کیسه)" dir="ltr" inputMode="numeric" placeholder="4200" />
              </div>
              <Field label="حداقل سفارش" dir="ltr" inputMode="numeric" placeholder="240" />
              <div>
                <label className="mb-2 block text-right text-sm text-ink-secondary">دسته‌بندی :</label>
                <select className="h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none">
                  <option>مصالح سفت کاری › سیمان</option>
                  <option>مصالح سفت کاری › آجر</option>
                  <option>مصالح سفت کاری › سفال</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-right text-sm text-ink-secondary">تصویر محصول :</label>
                <input type="file" className="h-12 w-full rounded-2xl bg-field px-4 py-3 text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white" />
              </div>
              <div className="flex items-center justify-between gap-3 pt-2">
                <button onClick={() => setCreating(false)} className="h-12 flex-1 rounded-2xl bg-ink-faint text-sm font-bold text-white">
                  انصراف
                </button>
                <PrimaryButton onClick={() => setCreating(false)} className="h-12 flex-1">
                  ثبت محصول
                </PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      )}

      <p className="mt-4 text-xs leading-6 text-ink-muted">
        جریان کامل فروشنده (ثبت‌نام تأمین‌کننده ← تایید ادمین ← ثبت محصول ← سفارش ← تسویه)
        طبق «جریان کاری سفارشات و مرسولات.docx» — endpoint ها:{" "}
        <span className="num" dir="ltr">/supplier/request · /supplier/products · /supplier/dashboard</span>
      </p>
    </PanelShell>
  );
}
