"use client";

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { PanelShell, PanelCard } from "@/components/panel/PanelKit";
import { adminExtrasApi } from "@/lib/api/admin";

/** Admin — تنظیمات کلی سایت (P3): GET/POST settings bulk. */
export default function AdminSettingsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => adminExtrasApi.settings.get(),
    retry: false,
  });

  const rows: Record<string, string> = Array.isArray(data?.data)
    ? Object.fromEntries((data.data as { key: string; value: string }[]).map((r) => [r.key, r.value]))
    : ((data?.data as Record<string, string>) ?? {});

  const [form, setForm] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);

  // همگام‌سازی فرم با دادهٔ سرور — adjust-state-during-render (بجای setState همگام در effect)
  const [prevData, setPrevData] = useState(data);
  if (data !== prevData) {
    setPrevData(data);
    setForm(rows);
  }

  const save = useMutation({
    mutationFn: () => adminExtrasApi.settings.updateBulk(form),
    onSuccess: () => {
      setOk(true);
      setTimeout(() => setOk(false), 3000);
    },
  });

  const KEYS: { key: string; label: string }[] = [
    { key: "site_name", label: "نام سایت" },
    { key: "support_phone", label: "تلفن پشتیبانی" },
    { key: "min_wholesale", label: "حداقل خرید عمده" },
    { key: "credit_percent", label: "درصد خرید اعتباری" },
  ];

  return (
    <PanelShell
      title="تنظیمات کلی"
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
      <PanelCard title="تنظیمات کلی سایت">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {KEYS.map(({ key, label }) => (
              <div key={key} className="flex items-center gap-3">
                <label className="w-40 shrink-0 text-sm text-ink-secondary">{label}</label>
                <input
                  value={form[key] ?? ""}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                  className="h-11 flex-1 rounded-xl bg-field px-4 text-sm outline-none"
                />
              </div>
            ))}
            {ok && <p className="text-sm text-success">تنظیمات ذخیره شد ✓</p>}
            <button
              onClick={() => save.mutate()}
              disabled={save.isPending}
              className="h-12 rounded-xl bg-brand px-8 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              {save.isPending ? "..." : "ذخیره تنظیمات"}
            </button>
          </div>
        )}
      </PanelCard>
    </PanelShell>
  );
}
