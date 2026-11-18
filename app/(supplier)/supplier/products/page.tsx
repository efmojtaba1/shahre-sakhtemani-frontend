"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, PanelCard, PanelTable, StatusBadge, type PanelColumn } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { supplierApi, type SupplierProduct } from "@/lib/api/supplier";
import { useImageUpload } from "@/lib/upload/prepare-image";
import { formatPriceInput } from "@/lib/design-tokens";

/** Supplier — محصولات من (مرحله ۵): لیست + ثبت محصول جدید (نیاز به تایید ادمین). */
export default function SupplierProductsPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", price: "", category_id: "", brand_id: "", description: "", suggested_price: "", stock: "", warehouse_code: "" });
  const imageUpload = useImageUpload();
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["supplier-products"],
    queryFn: () => supplierApi.products.list(),
  });

  const create = useMutation({
    mutationFn: () => {
      const fd = new FormData();
      fd.append("fa[name]", form.name);
      fd.append("price", form.price.replace(/,/g, ""));
      if (form.category_id) fd.append("category_id", form.category_id);
      if (form.brand_id) fd.append("brand_id", form.brand_id);
      fd.append("fa[description]", form.description);
      // doc line 332: قیمت پیشنهادی فروش / موجودی / کد انبارداری / عکس
      if (form.suggested_price) fd.append("suggested_price", form.suggested_price.replace(/,/g, ""));
      if (form.stock) fd.append("stock", form.stock);
      if (form.warehouse_code) fd.append("warehouse_code", form.warehouse_code);
      if (imageUpload.file) fd.append("image", imageUpload.file);
      return supplierApi.products.create(fd);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["supplier-products"] });
      setShowForm(false);
      setForm({ name: "", price: "", category_id: "", brand_id: "", description: "", suggested_price: "", stock: "", warehouse_code: "" });
      imageUpload.clear();
    },
    onError: () => setErr("ثبت نشد — فیلدها را چک کنید"),
  });

  const rows: SupplierProduct[] = Array.isArray(data?.data) ? (data!.data as SupplierProduct[]) : [];

  const columns: PanelColumn<SupplierProduct>[] = [
    { key: "id", header: "#", render: (r) => <span className="num text-ink-muted">{r.id}</span> },
    { key: "name", header: "نام محصول", render: (r) => <span className="font-medium text-ink">{r.name ?? "—"}</span> },
    { key: "price", header: "قیمت", render: (r) => <span className="num">{r.price ? new Intl.NumberFormat("en-US").format(Number(r.price)) : "—"}</span> },
    {
      key: "status",
      header: "وضعیت",
      render: (r) => {
        if (r.approval_status === "rejected") {
          return (
            <div className="space-y-1">
              <StatusBadge status="رد شده" tone="danger" />
              {Array.isArray(r.rejection_reasons) && r.rejection_reasons.length > 0 && (
                <ul className="list-disc space-y-0.5 pr-4 text-xs text-danger">
                  {r.rejection_reasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        }
        if (r.approval_status === "pending") {
          return <StatusBadge status="در انتظار تایید" tone="warning" />;
        }
        return r.is_active ? <StatusBadge status="فعال" tone="success" /> : <StatusBadge status="غیرفعال" tone="neutral" />;
      },
    },
  ];

  return (
    <PanelShell
      title="محصولات من"
      homeHref="/supplier"
      nav={[
        { href: "/supplier", label: "داشبورد", icon: "🏠" },
        { href: "/supplier/products", label: "محصولات", icon: "🧱" },
        { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
        { href: "/supplier/settlements", label: "تسویه حساب‌ها", icon: "💰" },
      ]}
    >
      <PanelCard
        title="محصولات"
        action={
          <button
            onClick={() => setShowForm((v) => !v)}
            className="rounded-xl bg-brand px-4 py-2 text-xs font-bold text-white hover:bg-brand-dark"
          >
            + محصول جدید
          </button>
        }
      >
        {showForm && (
          <div className="mb-4 space-y-3 rounded-2xl border border-border-subtle bg-surface-muted p-4">
            <p className="text-sm font-bold text-ink">ثبت محصول جدید</p>
            <p className="text-xs text-ink-muted">محصول پس از تایید ادمین در فروشگاه نمایش داده می‌شود.</p>
            <input placeholder="نام محصول" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none" />
            <div className="grid gap-3 sm:grid-cols-2">
              <input placeholder="قیمت (تومان)" dir="ltr" inputMode="numeric" value={form.price} onChange={(e) => setForm({ ...form, price: formatPriceInput(e.target.value) })} className="num h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none" />
              <input placeholder="شناسه دسته‌بندی" dir="ltr" inputMode="numeric" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="num h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none" />
            </div>
            <textarea placeholder="توضیحات" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 p-3 text-sm outline-none" />
            <div className="grid gap-3 sm:grid-cols-3">
              <input placeholder="قیمت پیشنهادی فروش (تومان)" dir="ltr" inputMode="numeric" value={form.suggested_price} onChange={(e) => setForm({ ...form, suggested_price: formatPriceInput(e.target.value) })} className="num h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none" />
              <input placeholder="موجودی کالا" dir="ltr" inputMode="numeric" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="num h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none" />
              <input placeholder="کد انبارداری" dir="ltr" value={form.warehouse_code} onChange={(e) => setForm({ ...form, warehouse_code: e.target.value })} className="h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 text-sm outline-none" />
            </div>
            <div>
              <label className="mb-2 block text-right text-sm text-ink-secondary">عکس محصول (استاندارد سایت):</label>
              {imageUpload.preview && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUpload.preview} alt="پیش‌نمایش" className="mb-2 h-24 rounded-xl object-cover" />
              )}
              <p className="mb-2 text-[11px] text-ink-muted">💡 عکس به‌صورت خودکار فشرده و بهینه می‌شود</p>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(e) => imageUpload.pick(e.target.files?.[0] ?? null)}
                className="h-11 w-full rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-4 py-2.5 text-sm text-ink-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white"
              />
            </div>
            {err && <p className="text-sm text-danger">{err}</p>}
            <div className="flex gap-2">
              <button onClick={() => create.mutate()} disabled={create.isPending} className="rounded-xl bg-success px-5 py-2 text-xs font-bold text-white disabled:opacity-60">
                {create.isPending ? "در حال ثبت..." : "ثبت محصول"}
              </button>
              <button onClick={() => setShowForm(false)} className="rounded-xl bg-field dark:bg-zinc-800/95 dark:text-gray-200 px-5 py-2 text-xs font-bold text-ink-secondary">انصراف</button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت محصولات" description="اتصال به سرور برقرار نشد" />
        ) : rows.length === 0 ? (
          <EmptyState icon="🧱" title="محصولی ثبت نکرده‌اید" description="اولین محصول خود را ثبت کنید" />
        ) : (
          <PanelTable columns={columns} data={rows} emptyMessage="محصولی یافت نشد" />
        )}
      </PanelCard>
    </PanelShell>
  );
}
