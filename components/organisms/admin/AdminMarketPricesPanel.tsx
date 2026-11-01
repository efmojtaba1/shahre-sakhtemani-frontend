"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { Button } from "@/components/atoms/Button";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPriceInput } from "@/lib/design-tokens";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import {
  useAdminMarketPrices,
  useCreateMarketPrice,
  type AdminMarketPriceRow,
} from "@/hooks/queries/use-admin-market-prices";

const inputCls =
  "h-11 rounded-xl bg-field px-4 text-sm outline-none focus:outline-none";

/**
 * قیمت روز بازار — لیست + ورود دستی.
 */
export function AdminMarketPricesPanel() {
  const { locale } = useLocale();
  const { formatMoney } = useCurrency();
  const { data: rows = [] } = useAdminMarketPrices();
  const create = useCreateMarketPrice();

  const [searchQuery, setSearchQuery] = useState("");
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

  const num = (v: string) =>
    v.trim() === "" ? undefined : Number(v.replace(/[^\d]/g, ""));

  const filtered = rows
    .filter((r) =>
      !searchQuery.trim()
        ? true
        : String(r.product ?? "")
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
    )
    .map((row, index) => ({ ...row, id: row.id ?? index }));

  const columns: DataTableColumn<AdminMarketPriceRow & { id: number }>[] = [
    {
      key: "product",
      header: "کالا",
      render: (r: AdminMarketPriceRow) => (
        <span className="text-ink">{r.product ?? "—"}</span>
      ),
    },
    {
      key: "unit",
      header: "واحد",
      render: (r: AdminMarketPriceRow) => (
        <span className="text-ink-muted">{r.unit ?? "—"}</span>
      ),
    },
    {
      key: "low",
      header: "پایین‌ترین",
      render: (r: AdminMarketPriceRow) => (
        <span className="num">{r.low ? formatMoney(Number(r.low)) : "—"}</span>
      ),
    },
    {
      key: "avg",
      header: "میانگین",
      render: (r: AdminMarketPriceRow) => (
        <span className="num font-bold">
          {r.avg ? formatMoney(Number(r.avg)) : "—"}
        </span>
      ),
    },
    {
      key: "high",
      header: "بالاترین",
      render: (r: AdminMarketPriceRow) => (
        <span className="num">{r.high ? formatMoney(Number(r.high)) : "—"}</span>
      ),
    },
    {
      key: "our_price",
      header: "قیمت ما",
      render: (r: AdminMarketPriceRow) => (
        <span className="num text-brand">
          {r.our_price ? formatMoney(Number(r.our_price)) : "—"}
        </span>
      ),
    },
    {
      key: "trend",
      header: "روند",
      render: (r: AdminMarketPriceRow) =>
        r.trend === "up" ? (
          <span className="text-danger">▲</span>
        ) : r.trend === "down" ? (
          <span className="text-success">▼</span>
        ) : (
          <span className="text-ink-faint">—</span>
        ),
    },
  ];

  const submit = () => {
    setErr(null);
    create.mutate(
      {
        product: form.product.trim(),
        unit: form.unit.trim() || undefined,
        low: num(form.low),
        high: num(form.high),
        avg: num(form.avg),
        our_price: num(form.our_price),
        trend: form.trend || undefined,
      },
      {
        onSuccess: () => {
          setForm({
            product: "",
            unit: "تومان/کیسه ۵۰kg",
            low: "",
            high: "",
            avg: "",
            our_price: "",
            trend: "",
          });
        },
        onError: () =>
          setErr("ثبت نشد — نام کالا و میانگین را پر کنید (اعداد بدون جداکننده)."),
      }
    );
  };

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-ink">ثبت قیمت امروز</h2>
        <p className="mb-4 text-xs text-ink-muted">
          قیمت‌ها همین امروز در نوار «قیمت روز سیمان و گچ» صفحه اصلی نمایش داده
          می‌شوند. روند (▲▼) اگر خالی بماند خودکار نسبت به قیمت قبلی همان کالا
          محاسبه می‌شود.
        </p>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            placeholder="نام کالا (مثلاً سیمان پورتلند تیپ ۲)"
            value={form.product}
            onChange={(e) => setForm({ ...form, product: e.target.value })}
            className={`${inputCls} sm:col-span-2 lg:col-span-3`}
          />
          <input
            placeholder="واحد (تومان/کیسه ۵۰kg)"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            className={inputCls}
          />
          <input
            placeholder="پایین‌ترین (تومان)"
            dir="ltr"
            inputMode="numeric"
            value={form.low}
            onChange={(e) => setForm({ ...form, low: formatPriceInput(e.target.value, locale) })}
            className={`num ${inputCls}`}
          />
          <input
            placeholder="میانگین (تومان) *"
            dir="ltr"
            inputMode="numeric"
            value={form.avg}
            onChange={(e) => setForm({ ...form, avg: formatPriceInput(e.target.value, locale) })}
            className={`num ${inputCls}`}
          />
          <input
            placeholder="بالاترین (تومان)"
            dir="ltr"
            inputMode="numeric"
            value={form.high}
            onChange={(e) => setForm({ ...form, high: formatPriceInput(e.target.value, locale) })}
            className={`num ${inputCls}`}
          />
          <input
            placeholder="قیمت ما (خالی = میانگین)"
            dir="ltr"
            inputMode="numeric"
            value={form.our_price}
            onChange={(e) => setForm({ ...form, our_price: formatPriceInput(e.target.value, locale) })}
            className={`num ${inputCls}`}
          />
          <select
            value={form.trend}
            onChange={(e) =>
              setForm({ ...form, trend: e.target.value as typeof form.trend })
            }
            className={`${inputCls} text-ink-secondary`}
          >
            <option value="">روند: خودکار</option>
            <option value="up">▲ صعودی</option>
            <option value="down">▼ نزولی</option>
            <option value="flat">— ثابت</option>
          </select>
        </div>
        <Button
          onClick={submit}
          disabled={
            create.isPending || !form.product.trim() || !num(form.avg)
          }
        >
          {create.isPending ? "..." : "ثبت قیمت امروز"}
        </Button>
        {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      </div>

      <AdminPanelSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="جستجوی کالا..."
      />

      <AdminListWithScrollbarRail snapOnMobile contentKey={`market-prices-${filtered.length}`}>
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="قیمتی یافت نشد"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
