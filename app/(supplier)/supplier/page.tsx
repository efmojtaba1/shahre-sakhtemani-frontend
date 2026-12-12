"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PanelShell,
  StatCard,
  PanelTable,
  PanelCard,
  StatusBadge,
  type PanelColumn,
} from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supplierApi, type SupplierOrder, type SupplierProduct, type SupplierSettlement } from "@/lib/api/supplier";
import { userExtrasApi } from "@/lib/api/user-extras";

/** داشبورد تأمین‌کننده متصل به API واقعی (/supplier/dashboard|products|orders|settlements). */

interface SupProduct {
  id: number;
  title: string;
  price: number;
  stock: number;
  status: string;
  tone: "success" | "warning" | "danger";
}
interface SupOrder {
  id: number;
  product: string;
  qty: number;
  total: number;
  status: string;
  date: string;
}
interface SupplierDash {
  wallet?: { withdrawable?: number; pending?: number };
  shipments_count?: { pending?: number; shipped?: number; delivered?: number };
  total_settled?: number;
}

const TABS = ["محصولات من", "سفارش‌های فروش", "تسویه حساب‌ها"] as const;

const ORDER_STATUS_FA: Record<string, string> = {
  pending: "در انتظار",
  preparing: "در حال آماده‌سازی",
  packed: "بسته‌بندی شده",
  shipped: "ارسال شده",
  delivered: "تحویل شده",
  canceled: "لغو شده",
  paid: "پرداخت شده",
};

const num = (n: number) => n.toLocaleString("en-US");

/** پاسخ بک‌اند می‌تواند آرایه مستقیم یا پیجینیتور لاراول باشد */
function rowsOf<T>(res: unknown): T[] {
  const body = (res as { data?: unknown })?.data;
  if (Array.isArray(body)) return body as T[];
  const inner = (body as { data?: unknown } | undefined)?.data;
  return Array.isArray(inner) ? (inner as T[]) : [];
}

export default function SupplierPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>("محصولات من");

  const { data: dash } = useQuery({
    queryKey: ["supplier-dashboard"],
    queryFn: () => supplierApi.dashboard(),
    retry: false,
  });
  const { data: productsData } = useQuery({
    queryKey: ["supplier-products"],
    queryFn: () => supplierApi.products.list(),
  });
  const { data: ordersData } = useQuery({
    queryKey: ["supplier-orders"],
    queryFn: () => supplierApi.orders.list(),
  });
  const { data: settlementsData } = useQuery({
    queryKey: ["supplier-settlements"],
    queryFn: () => supplierApi.settlements.list(),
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

  const stats = (dash?.data as { data?: SupplierDash } | undefined)?.data ?? {};

  const products: SupProduct[] = rowsOf<SupplierProduct>(productsData).map((p) => {
    const approval = p.approval_status;
    return {
      id: p.id,
      title: String(p.name ?? "—"),
      price: Number(p.price ?? 0),
      stock: Number((p as Record<string, unknown>).stock ?? 0),
      status:
        p.is_active === false
          ? "غیرفعال"
          : approval === "approved"
            ? "تایید شده"
            : approval === "rejected"
              ? "رد شده"
              : "در انتظار تایید",
      tone:
        p.is_active === false || approval === "rejected"
          ? "danger"
          : approval === "approved"
            ? "success"
            : "warning",
    };
  });

  const orders: SupOrder[] = rowsOf<SupplierOrder>(ordersData).map((o) => ({
    id: o.shipment_id,
    product: String(o.order_number ?? `#${o.shipment_id}`),
    qty: Number(o.items?.reduce((sum, it) => sum + Number(it.quantity ?? 0), 0) ?? 0),
    total: Number(o.items?.reduce((sum, it) => sum + Number(it.total ?? 0), 0) ?? 0),
    status: o.status?.label ?? ORDER_STATUS_FA[String(o.status?.value)] ?? "—",
    date: o.created_at
      ? new Date(String(o.created_at)).toLocaleDateString("fa-IR")
      : "—",
  }));

  const settlements: SupplierSettlement[] = rowsOf<SupplierSettlement>(settlementsData);

  const productCols: PanelColumn<SupProduct>[] = [
    {
      key: "actions",
      header: "عملیات",
      render: () => (
        <Link href="/supplier/products" className="text-xs font-bold text-brand hover:underline">
          مدیریت
        </Link>
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (p) => <StatusBadge status={p.status} tone={p.tone} />,
    },
    { key: "stock", header: "موجودی", render: (p) => <span className="num">{num(p.stock)}</span> },
    { key: "price", header: "قیمت (تومان)", render: (p) => <span className="num font-bold">{num(p.price)}</span> },
    { key: "title", header: "نام محصول", render: (p) => <span className="font-bold">{p.title}</span> },
  ];

  const orderCols: PanelColumn<SupOrder>[] = [
    { key: "date", header: "تاریخ", render: (o) => <span className="num text-ink-secondary">{o.date}</span> },
    {
      key: "status",
      header: "وضعیت",
      render: (o) => (
        <StatusBadge status={o.status} tone={o.status === "تحویل شده" || o.status === "پرداخت شده" ? "success" : "info"} />
      ),
    },
    { key: "total", header: "مبلغ (تومان)", render: (o) => <span className="num font-bold">{num(o.total)}</span> },
    { key: "qty", header: "تعداد اقلام", render: (o) => <span className="num">{o.qty}</span> },
    { key: "product", header: "شماره سفارش", render: (o) => <span className="num">{o.product}</span> },
    { key: "id", header: "شناسه", render: (o) => <span className="num text-brand">#{o.id}</span> },
  ];

  const settlementCols: PanelColumn<SupplierSettlement>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    {
      key: "amount",
      header: "مبلغ",
      render: (r) => <span className="num font-medium text-ink">{r.amount ? num(Number(r.amount)) : "—"}</span>,
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r) => <StatusBadge status={String(r.status ?? "PENDING")} tone="warning" />,
    },
  ];

  return (
    <PanelShell
      title="پنل فروشنده"
      homeHref="/"
      nav={[
        { href: "/supplier", label: "داشبورد", icon: "🏠" },
        { href: "/supplier/products", label: "محصولات", icon: "🧱" },
        { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
        { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
        { href: "/supplier/analytics", label: "تحلیل فروش", icon: "📈" },
        { href: "/supplier/location", label: "موقعیت ارسال", icon: "📍" },
        { href: "/supplier/settings", label: "تنظیمات", icon: "⚙️" },
        { href: "/supplier/tickets", label: "تیکت‌ها", icon: "💬" },
        { href: "/account", label: "حساب کاربری", icon: "👤" },
      ]}
    >
      {/* stats */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="محصولات" value={String(products.length)} icon="🧱" />
        <StatCard label="مرسولات در انتظار" value={String(stats.shipments_count?.pending ?? 0)} icon="📦" />
        <StatCard label="فروش تسویه‌شده (تومان)" value={num(Number(stats.total_settled ?? 0))} icon="💳" />
        <StatCard label="قابل برداشت (تومان)" value={num(Number(stats.wallet?.withdrawable ?? 0))} icon="⏳" />
      </div>

      {/* actions */}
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
        <Link
          href="/supplier/analytics"
          className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
        >
          📈 تحلیل فروش
        </Link>
      </div>

      <PanelCard
        title="مدیریت فروش"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/supplier/products"
              className="rounded-lg bg-brand px-4 py-1.5 text-xs font-bold text-white hover:bg-brand-dark"
            >
              + محصول جدید
            </Link>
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
        {tab === "محصولات من" &&
          (products.length ? (
            <PanelTable columns={productCols} data={products} />
          ) : (
            <EmptyState icon="🧱" title="محصولی ثبت نشده" description="از صفحه محصولات اولین محصول را ثبت کنید" />
          ))}
        {tab === "سفارش‌های فروش" &&
          (orders.length ? (
            <PanelTable columns={orderCols} data={orders} />
          ) : (
            <EmptyState icon="📦" title="سفارشی ثبت نشده" />
          ))}
        {tab === "تسویه حساب‌ها" &&
          (settlements.length ? (
            <PanelTable columns={settlementCols} data={settlements} />
          ) : (
            <EmptyState icon="💰" title="تسویه‌ای ثبت نشده" description="از صفحه تسویه حساب‌ها درخواست بدهید" />
          ))}
      </PanelCard>

      <p className="mt-4 text-xs leading-6 text-ink-muted">
        جریان کامل فروشنده (ثبت‌نام تأمین‌کننده ← تایید ادمین ← ثبت محصول ← سفارش ← تسویه) — endpointها:{" "}
        <span className="num" dir="ltr">
          /supplier/dashboard · /supplier/products · /supplier/orders · /supplier/settlements
        </span>
      </p>
    </PanelShell>
  );
}
