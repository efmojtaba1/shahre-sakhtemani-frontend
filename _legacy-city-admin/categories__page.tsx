"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { AdminCreatePanel } from "@/components/panel/AdminCreatePanel";
import { adminApi, type AdminCategory } from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";

/**
 * دسته‌بندی‌ها — چندزبانه (fa/en/ar):
 * بک‌اند برای ایجاد، { fa.name, en.name, ar.name } + attributes (حداقل یک ویژگی، دقیقاً یک تنوع‌ساز) می‌خواهد.
 * در ویرایش فقط ترجمه‌های واردشده ارسال می‌شود + attributes فعلی دسته برای پاس شدن ولیدیشن.
 */

/** ساخت payload چندزبانه از یک نام: fa پر می‌شود، en/ar از همان نام استفاده می‌کنند (بک‌اند هر سه را required دارد) */
function multilangName(name: string) {
  return {
    fa: { name },
    en: { name },
    ar: { name },
  };
}

export default function AdminCategoriesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-categories", q],
    queryFn: () => adminApi.categories.list(),
  });

  const create = useMutation({
    mutationFn: (name: string) => adminApi.categories.create(multilangName(name)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-categories"] }),
  });

  const update = useMutation({
    mutationFn: ({ id, name, row }: { id: number; name: string; row?: AdminCategory }) => {
      // بک‌اند در update هم attributes را required دارد — attributes فعلی دسته را پاس می‌دهیم
      const attributes = Array.isArray(row?.attributes)
        ? (row!.attributes as { id: number; is_filterable?: boolean; is_variation?: boolean }[]).map((a) => ({
            attribute_id: a.id,
            is_filterable: a.is_filterable ?? false,
            is_variation: a.is_variation ?? false,
          }))
        : undefined;
      return adminApi.categories.update(id, { ...multilangName(name), attributes });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      setEditingId(null);
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.categories.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-categories"] }),
  });

  const filtered = useMemo(() => {
    const rows: AdminCategory[] = Array.isArray(data?.data) ? (data!.data as AdminCategory[]) : [];
    return rows.filter((c) => (c.name ?? "").toLowerCase().includes(q.trim().toLowerCase()));
  }, [data, q]);

  useEffect(() => {
    editInputRef.current?.focus();
  }, [editingId]);

  function startEdit(category: AdminCategory) {
    setEditingId(category.id);
    setEditName(category.name ?? "");
    setEditError("");
  }

  async function saveEdit(category: AdminCategory) {
    if (!editName.trim()) {
      setEditError("نام نمی‌تواند خالی باشد");
      return;
    }
    try {
      await update.mutateAsync({ id: category.id, name: editName.trim(), row: category });
      setEditError("");
    } catch (e) {
      setEditError(toApiError(e).message || "ذخیره نشد");
    }
  }

  if (showCreate) {
    return (
      <PanelShell title="دسته‌بندی‌ها">
        <AdminCreatePanel
          title="ایجاد دسته‌بندی جدید"
          fields={[{ key: "name", label: "نام دسته‌بندی" }]}
          submitLabel="ایجاد دسته‌بندی"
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
    <PanelShell title="دسته‌بندی‌ها">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">مدیریت دسته‌بندی‌ها</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
        >
          <span className="text-base leading-none">+</span> دسته‌بندی جدید
        </button>
      </div>

      <AdminPanelSearchBar value={q} onChange={setQ} placeholder="جستجوی دسته‌بندی..." />

      <div className="mt-4 rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت دسته‌بندی‌ها" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="🏷️" title="دسته‌بندی‌ای یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "اولین دسته‌بندی را ایجاد کنید"} />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/10">
            {filtered.map((category) => (
              <li key={category.id} className="flex items-center gap-3 px-5 py-3.5">
                {editingId === category.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      ref={editInputRef}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveEdit(category)}
                      className="h-10 flex-1 rounded-xl border border-brand/40 bg-white px-3 text-sm outline-none dark:bg-zinc-800 dark:text-gray-200"
                    />
                    {editError && <span className="text-xs text-danger">{editError}</span>}
                    <button
                      onClick={() => saveEdit(category)}
                      disabled={update.isPending}
                      className="rounded-lg bg-success px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                    >
                      ذخیره
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="rounded-lg bg-field px-3 py-1.5 text-xs font-bold text-ink-secondary dark:bg-zinc-700 dark:text-gray-300"
                    >
                      لغو
                    </button>
                  </div>
                ) : (
                  <>
                    <span className="num w-8 text-ink-muted">{category.id}</span>
                    <span className="flex-1 text-sm font-medium text-ink dark:text-gray-200">{category.name}</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => startEdit(category)}
                        className="rounded-lg bg-field px-3 py-1.5 text-xs text-ink-secondary transition hover:text-brand dark:bg-zinc-700 dark:text-gray-300"
                      >
                        ویرایش
                      </button>
                      <button
                        onClick={() => confirm(`حذف دسته‌بندی «${category.name}»؟`) && remove.mutate(category.id)}
                        className="rounded-lg px-3 py-1.5 text-xs text-danger hover:bg-danger/10"
                      >
                        حذف
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">
        {filtered.length} دسته‌بندی
      </p>
    </PanelShell>
  );
}
