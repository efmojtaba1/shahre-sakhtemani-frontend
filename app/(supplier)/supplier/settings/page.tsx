"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { PanelShell, PanelCard } from "@/components/panel/PanelKit";
import { supplierApi } from "@/lib/api/supplier";
import { userExtrasApi } from "@/lib/api/user-extras";

const NAV = [
  { href: "/supplier", label: "داشبورد", icon: "🏠" },
  { href: "/supplier/products", label: "محصولات", icon: "🧱" },
  { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
  { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
  { href: "/supplier/analytics", label: "تحلیل فروش", icon: "📈" },
  { href: "/supplier/location", label: "موقعیت ارسال", icon: "📍" },
  { href: "/supplier/settings", label: "تنظیمات", icon: "⚙️" },
  { href: "/supplier/tickets", label: "تیکت‌ها", icon: "💬" },
];

/** تنظیمات فروشنده — حالت تعطیلات، روش‌های ارسال، خروجی داده */
export default function SupplierSettingsPage() {
  const vacation = useMutation({
    mutationFn: () => userExtrasApi.supplierExtras.toggleVacation(),
  });

  const { data: shipping } = useQuery({
    queryKey: ["supplier-shipping-methods"],
    queryFn: () => supplierApi.shippingMethods(),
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

  return (
    <PanelShell title="تنظیمات فروشنده" homeHref="/supplier" nav={NAV}>
      <div className="grid gap-4 lg:grid-cols-2">
        <PanelCard title="وضعیت فروش">
          <p className="mb-3 text-sm leading-6 text-ink-secondary">
            در حالت تعطیلات، سفارش جدید دریافت نمی‌کنید تا دوباره آن را خاموش کنید.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => vacation.mutate()}
              disabled={vacation.isPending}
              className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted disabled:opacity-60"
            >
              {vacation.isPending ? "…" : "🏖 تغییر حالت تعطیلات"}
            </button>
            <button
              onClick={exportCsv}
              className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
            >
              ⬇ خروجی CSV فروش
            </button>
            <Link
              href="/supplier/location"
              className="rounded-xl border border-border-subtle bg-white px-4 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-muted"
            >
              📍 موقعیت ارسال
            </Link>
          </div>
          {vacation.isSuccess && <p className="mt-3 text-xs text-success">حالت تعطیلات تغییر کرد</p>}
          {vacation.isError && <p className="mt-3 text-xs text-danger">تغییر اعمال نشد</p>}
        </PanelCard>

        <PanelCard title="روش‌های ارسال قابل استفاده">
          {!shipping?.data?.length ? (
            <p className="py-4 text-center text-sm text-ink-muted">روشی برای انبار شما تعریف نشده</p>
          ) : (
            <ul className="space-y-2">
              {shipping.data.map((m) => (
                <li key={m.id} className="flex items-center justify-between rounded-xl bg-surface-muted px-3 py-2 text-sm">
                  <span className="font-bold text-ink">{m.name}</span>
                  <span className="num text-xs text-ink-muted">
                    {m.min_base_price != null ? `از ${Number(m.min_base_price).toLocaleString("en-US")} تومان` : m.code}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {shipping?.warehouse_city_name && (
            <p className="mt-3 text-xs text-ink-muted">
              شهر انبار: <span className="font-bold text-ink-secondary">{shipping.warehouse_city_name}</span>
            </p>
          )}
        </PanelCard>
      </div>
    </PanelShell>
  );
}
