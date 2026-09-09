"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PanelShell, StatusBadge } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { adminApi } from "@/lib/api/admin";

/**
 * کاربران — لیست واقعی از /admin/users (الگوی Coffeshop AdminUsersPanel).
 */
export default function AdminUsersPage() {
  const [q, setQ] = useState("");

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-users", q],
    queryFn: () => adminApi.users.list({ q: q || undefined, per_page: 20 } as Record<string, string | number>),
  });

  const rows: Record<string, unknown>[] = Array.isArray(data?.data)
    ? (data!.data as Record<string, unknown>[])
    : [];
  const filtered = rows.filter((r) => {
    const name = String(r.name ?? r.first_name ?? "");
    const mobile = String(r.mobile ?? r.phone ?? "");
    const needle = q.trim().toLowerCase();
    return !needle || name.toLowerCase().includes(needle) || mobile.includes(needle);
  });

  return (
    <PanelShell title="کاربران">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">مدیریت کاربران</h1>
      </div>

      <AdminPanelSearchBar value={q} onChange={setQ} placeholder="جستجوی نام یا موبایل..." />

      <div className="mt-4 overflow-hidden rounded-2xl border border-gray-100 bg-white transition-colors dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت کاربران" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="👤" title="کاربری یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "هنوز کاربری ثبت نشده"} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="bg-surface-muted dark:bg-zinc-900">
                <tr className="text-zinc-600 dark:text-gray-300">
                  <th className="px-5 py-3.5 text-start font-medium">#</th>
                  <th className="px-5 py-3.5 text-start font-medium">نام</th>
                  <th className="px-5 py-3.5 text-start font-medium">موبایل</th>
                  <th className="px-5 py-3.5 text-start font-medium">ایمیل</th>
                  <th className="px-5 py-3.5 text-start font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {filtered.map((u) => (
                  <tr key={String(u.id)} className="transition-colors hover:bg-surface-muted/60 dark:hover:bg-zinc-900/60">
                    <td className="num px-5 py-3.5 text-ink-muted">{String(u.id)}</td>
                    <td className="px-5 py-3.5 font-medium text-ink dark:text-gray-200">
                      {String(u.name ?? u.first_name ?? "—")}
                      {" "}
                      {String(u.family ?? u.last_name ?? "")}
                    </td>
                    <td className="num px-5 py-3.5 text-ink-secondary dark:text-gray-300" dir="ltr">
                      {String(u.mobile ?? u.phone ?? "—")}
                    </td>
                    <td className="px-5 py-3.5 text-ink-secondary dark:text-gray-300" dir="ltr">
                      {String(u.email ?? "—")}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge
                        status={u.phone_verified_at ? "تایید شده" : "در انتظار"}
                        tone={u.phone_verified_at ? "success" : "warning"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">{filtered.length} کاربر</p>
    </PanelShell>
  );
}
