"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { AdminCreatePanel } from "@/components/panel/AdminCreatePanel";
import { adminApi, type AdminBrand } from "@/lib/api/admin";
import { toApiError } from "@/lib/api/client";

/**
 * برندها — الگوی کامل Coffeshop AdminBrandsPanel:
 * جستجوی شیک + لیست با ویرایش درون‌خطی + پنل ایجاد با دکمه بازگشت + دارک/لایت.
 * بک‌اند چندزبانه است: ایجاد { fa.name, en.name, ar.name } (هر سه required)، ویرایش همین ساختار.
 */

/** ساخت payload چندزبانه از یک نام: هر سه زبان با همان نام پر می‌شوند */
function multilangName(name: string) {
  return {
    fa: { name },
    en: { name },
    ar: { name },
  };
}

export default function AdminBrandsPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-brands", q],
    queryFn: () => adminApi.brands.list(),
  });

  const create = useMutation({
    mutationFn: (name: string) => adminApi.brands.create(multilangName(name)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-brands"] }),
  });

  const update = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      adminApi.brands.update(id, multilangName(name)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-brands"] });
      setEditingId(null);
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.brands.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-brands"] }),
  });

  const filtered = useMemo(() => {
    const rows: AdminBrand[] = Array.isArray(data?.data) ? (data!.data as AdminBrand[]) : [];
    return rows.filter((b) => (b.name ?? "").toLowerCase().includes(q.trim().toLowerCase()));
  }, [data, q]);

  useEffect(() => {
    editInputRef.current?.focus();
  }, [editingId]);

  function startEdit(brand: AdminBrand) {
    setEditingId(brand.id);
    setEditName(brand.name ?? "");
    setEditError("");
  }

  async function saveEdit(id: number) {
    if (!editName.trim()) {
      setEditError("نام نمی‌تواند خالی باشد");
      return;
    }
    try {
      await update.mutateAsync({ id, name: editName.trim() });
      setEditError("");
    } catch (e) {
      setEditError(toApiError(e).message || "ذخیره نشد");
    }
  }

  if (showCreate) {
    return (
      <PanelShell title="برندها">
        <AdminCreatePanel
          title="ایجاد برند جدید"
          fields={[{ key: "name", label: "نام برند" }]}
          submitLabel="ایجاد برند"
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
    <PanelShell title="برندها">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">مدیریت برندها</h1>
        <button
          onClick={() => setShowCreate(true)}
          className="flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
        >
          <span className="text-base leading-none">+</span> برند جدید
        </button>
      </div>

      <AdminPanelSearchBar value={q} onChange={setQ} placeholder="جستجوی برند..." />

      <div className="mt-4 rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت برندها" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="🏷️" title="برندی یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "اولین برند را ایجاد کنید"} />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/10">
            {filtered.map((brand) => (
              <li key={brand.id} className="flex items-center gap-3 px-5 py-3.5">
                {editingId === brand.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      ref={editInputRef}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && saveEdit(brand.id)}
                      className="h-10 flex-1 rounded-xl border border-brand/40 bg-white px-3 text-sm outline-none dark:bg-zinc-800 dark:text-gray-200"
                    />
                    {editError && <span className="text-xs text-danger">{editError}</span>}
                    <button
                      onClick={() => saveEdit(brand.id)}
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
                    <span className="num w-8 text-ink-muted">{brand.id}</span>
                    <span className="flex-1 text-sm font-medium text-ink dark:text-gray-200">{brand.name}</span>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => startEdit(brand)}
                        className="rounded-lg bg-field px-3 py-1.5 text-xs text-ink-secondary transition hover:text-brand dark:bg-zinc-700 dark:text-gray-300"
                      >
                        ویرایش
                      </button>
                      <button
                        onClick={() => confirm(`حذف برند «${brand.name}»؟`) && remove.mutate(brand.id)}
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
        {filtered.length} برند
      </p>
    </PanelShell>
  );
}
