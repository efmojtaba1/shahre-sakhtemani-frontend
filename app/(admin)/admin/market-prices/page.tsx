"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminApi, type AdminMarketPrice } from "@/lib/api/admin";
import { formatPrice, formatJalali } from "@/lib/design-tokens";

const inputCls = "h-11 rounded-xl bg-field px-4 text-sm outline-none";

/** Admin — قیمت روز بازار (بورس کالا): لیست + ورود دستی مطابق قرارداد BE (product/unit/low/high/avg/our_price/trend). */
export default function AdminMarketPricesPage() {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    product: "",
    unit: "تومان/کیسه ۵۰kg",
    low: "",
    high: "",
    avg: "",
    our_price: "",
    trend: "" as "" | "up" | "down" | "flat",
  });
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-market-prices"],
    queryFn: () => adminApi.marketPrices.list(),
  });

  const num = (v: string) => (v.trim() === "" ? undefined : Number(v.replace(/[^\d]/g, "")));

  const create = useMutation({
    mutationFn: () =>
      adminApi.marketPrices.create({
        product: form.product.trim(),
        unit: form.unit.trim() || undefined,
        low: num(form.low),
        high: num(form.high),
        avg: num(form.avg),
        our_price: num(form.our_price),
        trend: form.trend || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-market-prices"] });
      setForm({ product: "", unit: "تومان/کیسه ۵۰kg", low: "", high: "", avg: "", our_price: "", trend: "" });
      setErr(null);
    },
    onError: () => setErr("ثبت نشد — نام کالا و میانگین را پر کنید (اعداد بدون جداکننده)."),
  });

  const rows: AdminMarketPrice[] = Array.isArray(data?.data) ? (data!.data as AdminMarketPrice[]) : [];

  const columns: PanelColumn<AdminMarketPrice>[] = [
    { key: "product", header: "کالا", render: (r) => <span className="text-ink">{r.product ?? "—"}</span> },
    { key: "unit", header: "واحد", render: (r) => <span className="text-ink-muted">{(r as { unit?: string }).unit ?? "—"}</span> },
    { key: "low", header: "پایین‌ترین", render: (r) => <span className="num">{(r as { low?: number }).low ? formatPrice(Number((r as { low?: number }).low)) : "—"}</span> },
    { key: "avg", header: "میانگین", render: (r) => <span className="num font-bold">{(r as { avg?: number }).avg ? formatPrice(Number((r as { avg?: number }).avg)) : "—"}</span> },
    { key: "high", header: "بالاترین", render: (r) => <span className="num">{(r as { high?: number }).high ? formatPrice(Number((r as { high?: number }).high)) : "—"}</span> },
    { key: "our_price", header: "قیمت ما", render: (r) => <span className="num text-brand">{(r as { our_price?: number }).our_price ? formatPrice(Number((r as { our_price?: number }).our_price)) : "—"}</span> },
    {
      key: "trend",
      header: "روند",
      render: (r) => {
        const t = (r as { trend?: string }).trend;
        return t === "up" ? <span className="text-danger">▲</span> : t === "down" ? <span className="text-success">▼</span> : <span className="text-ink-faint">—</span>;
      },
    },
    {
      key: "price_date",
      header: "تاریخ",
      render: (r) => {
        const d = (r as { price_date?: string }).price_date;
        return <span className="num text-ink-secondary">{d ? formatJalali(d) : "—"}</span>;
      },
    },
  ];

  return (
    <PanelShell
      title="قیمت روز بازار"
      homeHref="/admin"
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
      <PanelCard title="ثبت قیمت امروز">
        <p className="mb-4 text-xs text-ink-muted">
          قیمت‌ها همین امروز در نوار «قیمت روز سیمان و گچ» صفحه اصلی نمایش داده می‌شوند. روند (▲▼) اگر خالی بماند
          خودکار نسبت به قیمت قبلی همان کالا محاسبه می‌شود.
        </p>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input placeholder="نام کالا (مثلاً سیمان پورتلند تیپ ۲)" value={form.product}
            onChange={(e) => setForm({ ...form, product: e.target.value })} className={`${inputCls} sm:col-span-2 lg:col-span-3`} />
          <input placeholder="واحد (تومان/کیسه ۵۰kg)" value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })} className={inputCls} />
          <input placeholder="پایین‌ترین (تومان)" dir="ltr" inputMode="numeric" value={form.low}
            onChange={(e) => setForm({ ...form, low: e.target.value })} className={`num ${inputCls}`} />
          <input placeholder="میانگین (تومان) *" dir="ltr" inputMode="numeric" value={form.avg}
            onChange={(e) => setForm({ ...form, avg: e.target.value })} className={`num ${inputCls}`} />
          <input placeholder="بالاترین (تومان)" dir="ltr" inputMode="numeric" value={form.high}
            onChange={(e) => setForm({ ...form, high: e.target.value })} className={`num ${inputCls}`} />
          <input placeholder="قیمت ما (خالی = میانگین)" dir="ltr" inputMode="numeric" value={form.our_price}
            onChange={(e) => setForm({ ...form, our_price: e.target.value })} className={`num ${inputCls}`} />
          <select value={form.trend} onChange={(e) => setForm({ ...form, trend: e.target.value as typeof form.trend })}
            className={`${inputCls} text-ink-secondary`}>
            <option value="">روند: خودکار</option>
            <option value="up">▲ صعودی</option>
            <option value="down">▼ نزولی</option>
            <option value="flat">— ثابت</option>
          </select>
        </div>
        <button
          onClick={() => create.mutate()}
          disabled={create.isPending || !form.product.trim() || !form.avg}
          className="h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {create.isPending ? "..." : "ثبت قیمت امروز"}
        </button>
        {err && <p className="mt-3 text-sm text-danger">{err}</p>}

        <div className="mt-6">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
              ))}
            </div>
          ) : isError ? (
            <EmptyState icon="⚠️" title="خطا در دریافت قیمت‌ها" description="اتصال به سرور برقرار نشد" />
          ) : rows.length === 0 ? (
            <EmptyState icon="💹" title="قیمتی ثبت نشده" description="اولین قیمت روز را وارد کنید" />
          ) : (
            <PanelTable columns={columns} data={rows} emptyMessage="قیمتی یافت نشد" />
          )}
        </div>
      </PanelCard>
    </PanelShell>
  );
}
