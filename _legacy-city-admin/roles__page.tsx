"use client";

import { useQuery } from "@tanstack/react-query";
import { PanelShell } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { adminRolesApi } from "@/lib/api/admin";

/**
 * نقش‌ها و دسترسی‌ها — لیست نقش‌ها با شمارش دسترسی‌ها (الگوی کافیشاپ AdminRolesPanel).
 */
export default function AdminRolesPage() {
  const roles = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => adminRolesApi.list(),
    retry: false,
  });
  const permissions = useQuery({
    queryKey: ["admin-permissions"],
    queryFn: () => adminRolesApi.permissions(),
    retry: false,
  });

  const roleRows: Record<string, unknown>[] = Array.isArray(roles.data?.data)
    ? (roles.data.data as Record<string, unknown>[])
    : [];
  const permRows: Record<string, unknown>[] = Array.isArray(permissions.data?.data)
    ? (permissions.data.data as Record<string, unknown>[])
    : [];

  return (
    <PanelShell title="نقش‌ها و دسترسی‌ها">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">نقش‌ها</h1>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white transition-colors dark:border-white/10 dark:bg-zinc-800">
        {roles.isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : roles.isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت نقش‌ها" description="دوباره تلاش کنید" />
        ) : roleRows.length === 0 ? (
          <EmptyState icon="🛡" title="نقشی یافت نشد" />
        ) : (
          <ul className="divide-y divide-gray-100 dark:divide-white/10">
            {roleRows.map((role) => (
              <li key={String(role.id)} className="flex items-center gap-3 px-5 py-4">
                <span className="text-lg" aria-hidden>🛡</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink dark:text-gray-200">
                    {String(role.name ?? role.title ?? "—")}
                  </p>
                  <p className="truncate text-xs text-ink-muted">
                    {String(role.description ?? role.label_fa ?? "")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mb-4 mt-8 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">دسترسی‌ها</h1>
        <span className="text-xs text-ink-muted">{permRows.length} دسترسی</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {permissions.isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-surface-lavender/50" />
          ))
        ) : permissions.isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت دسترسی‌ها" className="sm:col-span-2 lg:col-span-3" />
        ) : permRows.length === 0 ? (
          <EmptyState icon="🔑" title="دسترسی‌ای یافت نشد" className="sm:col-span-2 lg:col-span-3" />
        ) : (
          permRows.map((perm) => (
            <div
              key={String(perm.id)}
              className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800"
            >
              <p className="text-sm font-bold text-ink dark:text-gray-200">
                {String(perm.name ?? perm.title ?? "—")}
              </p>
              <p className="mt-1 truncate text-xs text-ink-muted">{String(perm.label ?? "")}</p>
            </div>
          ))
        )}
      </div>
    </PanelShell>
  );
}
