"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { AdminCreatePanel } from "@/components/panel/AdminCreatePanel";
import { adminExtrasApi } from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";

/** کمپین‌های فروش ویژه — ایجاد مستلزم title + بازهٔ زمانی + آیتم‌ها است؛ فرم ساده فعلی صرفاً placeholder است و خطای بک‌اند را نشان می‌دهد */
export default function AdminFlashSalesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-flashSales", q],
    queryFn: () => adminExtrasApi.flashSales.list(),
  });

  const create = useMutation({
    mutationFn: (name: string) =>
      // بک‌اند: title + start_at/end_at + items لازم دارد — فعلاً فقط title ارسال می‌شود تا 422 با پیام دقیق نمایش داده شود
      adminExtrasApi.flashSales.create({ title: name }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-flashSales"] }),
  });

  const filtered = useMemo(() => {
    const rows: { id: number; name?: string }[] = Array.isArray(data?.data)
      ? (data!.data as { id: number; name?: string }[])
      : [];
    return rows.filter((r) => (r.name ?? "").toLowerCase().includes(q.trim().toLowerCase()));
  }, [data, q]);

  if (showCreate) {
    return (
      <PanelShell title="ویژگی‌ها">
        <AdminCreatePanel
          title="ایجاد کمپین فروش ویژه"
          fields={[{ key: "name", label: "نام کمپین" }]}
          submitLabel="ایجاد ویژگی"
          onBack={() => setShowCreate(false)}
          isPending={create.isPending}
          submitError={create.error ? toApiError(create.error).message : undefined}
          onSubmit={async (values) => {
            await create.mutateAsync(values.name);
            setShowCreate(false);
          }}
        />
      </PanelShell>
    );
  }

  return (
    <PanelShell title="ویژگی‌ها">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">فروش‌های ویژه</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
        >
          <span className="text-base leading-none">+</span> کمپین جدید
        </button>
      </div>

      <AdminPanelSearchBar value={q} onChange={setQ} placeholder="جستجوی کمپین..." />

      <div className="mt-4 rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت کمپین‌ها" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="⚙️" title="کمپینی یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "اولین کمپین را ایجاد کنید"} />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/10">
            {filtered.map((row) => (
              <li key={row.id} className="flex items-center justify-between px-5 py-3.5">
                <span className="num w-8 text-ink-muted">{row.id}</span>
                <span className="flex-1 text-sm font-medium text-ink dark:text-gray-200">{row.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">{filtered.length} کمپین</p>
    </PanelShell>
  );
}
