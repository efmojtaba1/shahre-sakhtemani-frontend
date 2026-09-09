"use client";

import Link from "next/link";
import { useState } from "react";
import { PanelShell, StatCard, PanelTable, PanelCard, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";

/**
 * Admin dashboard — structure from Coffeshop AdminDashboard (StatCards grid +
 * quick actions) reskinned; data endpoints per شهر ساختمانی API docs (admin/*).
 */

interface AdminUser { id: number; name: string; phone: string; role: string; date: string }
interface AdminOrder { id: number; customer: string; total: number; status: string; date: string }
interface AdminSupplier { id: number; name: string; city: string; products: number; status: string }

const USERS: AdminUser[] = [
  { id: 1, name: "مجتبی افتخاری", phone: "09171234567", role: "کاربر", date: "۱۴۰۵/۰۶/۰۱" },
  { id: 2, name: "سید خریــد", phone: "09171112233", role: "فروشنده", date: "۱۴۰۵/۰۵/۲۸" },
  { id: 3, name: "فسیــد پیشتــاز", phone: "09174445566", role: "فروشنده", date: "۱۴۰۵/۰۵/۲۰" },
];

const ORDERS: AdminOrder[] = [
  { id: 1042, customer: "مجتبی افتخاری", total: 12_500_000, status: "پرداخت شده", date: "۱۴۰۵/۰۶/۰۹" },
  { id: 1041, customer: "شرکت عمران پارس", total: 48_200_000, status: "در حال پردازش", date: "۱۴۰۵/۰۶/۰۸" },
  { id: 1040, customer: "سعید محمدی", total: 3_750_000, status: "لغو شده", date: "۱۴۰۵/۰۶/۰۷" },
];

const SUPPLIERS: AdminSupplier[] = [
  { id: 1, name: "سید خریــد", city: "تهران", products: 14, status: "تایید شده" },
  { id: 2, name: "فسیــد پیشتــاز", city: "تهران", products: 9, status: "در انتظار تایید" },
];

const TABS = ["کاربران", "سفارش‌ها", "فروشندگان"] as const;

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("کاربران");

  const userCols: PanelColumn<AdminUser>[] = [
    { key: "date", header: "تاریخ عضویت", render: (u) => <span className="num text-ink-secondary">{u.date}</span> },
    { key: "phone", header: "شماره همراه", render: (u) => <span className="num" dir="ltr">{u.phone}</span> },
    { key: "role", header: "نقش", render: (u) => <StatusBadge status={u.role} tone={u.role === "فروشنده" ? "info" : "neutral"} /> },
    { key: "name", header: "نام و نام خانوادگی", render: (u) => <span className="font-bold">{u.name}</span> },
  ];

  const orderCols: PanelColumn<AdminOrder>[] = [
    { key: "date", header: "تاریخ", render: (o) => <span className="num text-ink-secondary">{o.date}</span> },
    {
      key: "status",
      header: "وضعیت",
      render: (o) => (
        <StatusBadge
          status={o.status}
          tone={o.status === "پرداخت شده" ? "success" : o.status === "لغو شده" ? "danger" : "warning"}
        />
      ),
    },
    { key: "total", header: "مبلغ (تومان)", render: (o) => <span className="num font-bold">{o.total.toLocaleString("en-US")}</span> },
    { key: "customer", header: "مشتری", render: (o) => o.customer },
    { key: "id", header: "شماره سفارش", render: (o) => <span className="num text-brand">#{o.id}</span> },
  ];

  const supplierCols: PanelColumn<AdminSupplier>[] = [
    { key: "status", header: "وضعیت", render: (s) => <StatusBadge status={s.status} tone={s.status === "تایید شده" ? "success" : "warning"} /> },
    { key: "products", header: "تعداد محصولات", render: (s) => <span className="num">{s.products}</span> },
    { key: "city", header: "شهر", render: (s) => s.city },
    { key: "name", header: "نام فروشنده", render: (s) => <span className="font-bold">{s.name}</span> },
  ];

  return (
    <PanelShell
      title="پنل مدیریت شهر ساختمانی"
      homeHref="/"
      nav={[
        { href: "/admin", label: "داشبورد", icon: "📊" },
        { href: "/admin/products", label: "محصولات", icon: "🧱" },
        { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: "🗂️" },
        { href: "/admin/brands", label: "برندها", icon: "🏷️" },
        { href: "/admin/orders", label: "سفارش‌ها", icon: "📦" },
        { href: "/admin/suppliers", label: "فروشندگان", icon: "🏭" },
        { href: "/admin/inquiries", label: "استعلام‌ها", icon: "📋" },
        { href: "/admin/market-prices", label: "قیمت روز", icon: "💹" },
        { href: "/admin/withdrawals", label: "برداشت‌ها", icon: "💳" },
        { href: "/admin/shipments", label: "مرسولات", icon: "🚚" },
        { href: "/admin/settings", label: "تنظیمات", icon: "⚙️" },
        { href: "/admin/analytics", label: "تحلیل‌ها", icon: "📈" },
      ]}
    >
      {/* stat cards — Coffeshop pattern */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="کاربران" value="۲,۴۸۱" icon="👤" href="/admin" />
        <StatCard label="کل محصولات" value="۱,۱۳۰" icon="🧱" href="/admin" />
        <StatCard label="سفارش‌های امروز" value="۳۶" icon="📦" href="/admin" />
        <StatCard label="درخواست‌های برداشت" value="۷" icon="💳" href="/admin" />
      </div>

      {/* quick actions — دسترسی سریع */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { href: "/admin/products", label: "محصولات", icon: "📦" },
          { href: "/admin/discount-codes", label: "کد تخفیف", icon: "🎟" },
          { href: "/admin/suppliers", label: "فروشندگان", icon: "🏭" },
          { href: "/admin/market-prices", label: "قیمت روز", icon: "💹" },
          { href: "/admin/analytics", label: "تحلیل‌ها", icon: "📈" },
        ].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="flex flex-col items-center gap-2 rounded-2xl border border-gray-100 bg-white p-4 text-center shadow-sm transition-all hover:border-brand/40 hover:shadow-md dark:border-white/10 dark:bg-zinc-800"
          >
            <span className="text-2xl" aria-hidden>{a.icon}</span>
            <span className="text-xs font-bold text-ink dark:text-gray-200">{a.label}</span>
          </Link>
        ))}
      </div>

      {/* tabs + table */}
      <PanelCard
        title="مدیریت"
        action={
          <div className="flex gap-2">
            {TABS.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  tab === t ? "bg-brand text-white" : "bg-surface-muted text-ink-secondary"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        }
      >
        {tab === "کاربران" && <PanelTable columns={userCols} data={USERS} />}
        {tab === "سفارش‌ها" && <PanelTable columns={orderCols} data={ORDERS} />}
        {tab === "فروشندگان" && <PanelTable columns={supplierCols} data={SUPPLIERS} />}
      </PanelCard>

      <p className="mt-4 text-xs leading-6 text-ink-muted">
        بخش‌های کامل (محصولات، برندها، دسته‌بندی‌ها، بنرها، تنظیمات، ACL) مطابق مستندات API ادمین
        آماده اتصال به <span className="num">/admin/*</span> هستند — داده‌های بالا نمونه هستند.
      </p>
    </PanelShell>
  );
}
