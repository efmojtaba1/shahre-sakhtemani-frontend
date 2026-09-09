"use client";

import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { AdminCreatePanel } from "@/components/panel/AdminCreatePanel";
import { adminApi } from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";

/** تگ‌ها — الگوی Coffeshop (ایجاد + حذف). بک‌اند چندزبانه: { fa.name, en.name, ar.name } */
export default function AdminTagsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-tags", q],
    queryFn: () => adminApi.tags.list(),
  });

  const create = useMutation({
    mutationFn: (name: string) =>
      adminApi.tags.create({ fa: { name }, en: { name }, ar: { name } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-tags"] }),
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.tags.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-tags"] }),
  });

  const filtered = useMemo(() => {
    const rows: { id: number; name?: string }[] = Array.isArray(data?.data)
      ? (data!.data as { id: number; name?: string }[])
      : [];
    return rows.filter((row) => (row.name ?? "").toLowerCase().includes(q.trim().toLowerCase()));
  }, [data, q]);

  if (showCreate) {
    return (
      <PanelShell title="تگ‌ها">
        <AdminCreatePanel
          title="ایجاد تگ جدید"
          fields={[{ key: "name", label: "نام تگ" }]}
          submitLabel="ایجاد تگ"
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
    <PanelShell title="تگ‌ها">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">مدیریت تگ‌ها</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
        >
          <span className="text-base leading-none">+</span> تگ جدید
        </button>
      </div>

      <AdminPanelSearchBar value={q} onChange={setQ} placeholder="جستجوی تگ..." />

      <div className="mt-4 rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت تگ‌ها" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="🏷️" title="تگی یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "اولین تگ را ایجاد کنید"} />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/10">
            {filtered.map((tag) => (
              <li key={tag.id} className="flex items-center justify-between px-5 py-3.5">
                <span className="num w-8 text-ink-muted">{tag.id}</span>
                <span className="flex-1 text-sm font-medium text-ink dark:text-gray-200">{tag.name}</span>
                <button
                  onClick={() => confirm(`حذف تگ «${tag.name}»؟`) && remove.mutate(tag.id)}
                  className="rounded-lg px-3 py-1.5 text-xs text-danger hover:bg-danger/10"
                >
                  حذف
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">{filtered.length} تگ</p>
    </PanelShell>
  );
}
