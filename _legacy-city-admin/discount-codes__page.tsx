"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PanelShell, StatusBadge } from "@/components/panel/PanelKit";
import { EmptyState } from "@/components/ui/EmptyState";
import { AdminPanelSearchBar } from "@/components/panel/AdminPanelSearchBar";
import { adminDiscountApi, type AdminDiscountCode } from "@/lib/api/admin";
import { formatPrice } from "@/lib/design-tokens";

/**
 * کدهای تخفیف — الگوی کافیشاپ AdminDiscountCodesListPanel + CreatePanel.
 * CRUD کامل روی /admin/discount-codes.
 */
export default function AdminDiscountCodesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["admin-discount-codes"],
    queryFn: () => adminDiscountApi.list(),
  });

  const create = useMutation({
    mutationFn: (payload: Record<string, unknown>) => adminDiscountApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-discount-codes"] });
      setShowCreate(false);
    },
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminDiscountApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-discount-codes"] }),
  });

  const rows: AdminDiscountCode[] = Array.isArray(data?.data)
    ? (data!.data as AdminDiscountCode[])
    : [];
  const filtered = rows.filter((c) =>
    !q.trim() || c.code.toLowerCase().includes(q.trim().toLowerCase()),
  );

  if (showCreate) {
    return (
      <PanelShell title="کدهای تخفیف">
        <DiscountCreatePanel
          onBack={() => setShowCreate(false)}
          onSubmit={async (payload) => {
            await create.mutateAsync(payload);
          }}
          isPending={create.isPending}
        />
      </PanelShell>
    );
  }

  return (
    <PanelShell title="کدهای تخفیف">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">مدیریت کدهای تخفیف</h1>
      </div>

      <AdminPanelSearchBar
        value={q}
        onChange={setQ}
        placeholder="جستجوی کد..."
        trailing={
          <button
            onClick={() => setShowCreate(true)}
            className="h-9 rounded-xl bg-brand px-4 text-xs font-bold text-white transition hover:bg-brand-dark"
          >
            + کد جدید
          </button>
        }
      />

      <div className="mt-4 overflow-hidden rounded-2xl border border-gray-100 bg-white transition-colors dark:border-white/10 dark:bg-zinc-800">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-lavender/50" />
            ))}
          </div>
        ) : isError ? (
          <EmptyState icon="⚠️" title="خطا در دریافت کدها" description="دوباره تلاش کنید" />
        ) : filtered.length === 0 ? (
          <EmptyState icon="🎟" title="کدی یافت نشد" description={q ? "نتیجه‌ای برای این جستجو نیست" : "اولین کد تخفیف را ایجاد کنید"} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <thead className="bg-surface-muted dark:bg-zinc-900">
                <tr className="text-zinc-600 dark:text-gray-300">
                  <th className="px-5 py-3.5 text-start font-medium">کد</th>
                  <th className="px-5 py-3.5 text-start font-medium">نوع</th>
                  <th className="px-5 py-3.5 text-start font-medium">مقدار</th>
                  <th className="px-5 py-3.5 text-start font-medium">حداقل خرید</th>
                  <th className="px-5 py-3.5 text-start font-medium">سقف استفاده</th>
                  <th className="px-5 py-3.5 text-start font-medium">انقضا</th>
                  <th className="px-5 py-3.5 text-start font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/10">
                {filtered.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-surface-muted/60 dark:hover:bg-zinc-900/60">
                    <td className="px-5 py-3.5 font-bold text-brand" dir="ltr">{c.code}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.type === "percentage" ? "درصدی" : "مبلغ ثابت"} tone="info" />
                    </td>
                    <td className="num px-5 py-3.5 text-ink dark:text-gray-200">
                      {c.type === "percentage" ? `${c.value}٪` : formatPrice(c.value)}
                    </td>
                    <td className="num px-5 py-3.5 text-ink-secondary dark:text-gray-300">
                      {c.min_purchase_amount ? formatPrice(c.min_purchase_amount) : "—"}
                    </td>
                    <td className="num px-5 py-3.5 text-ink-secondary dark:text-gray-300">
                      {c.usage_limit ?? "∞"}
                    </td>
                    <td className="num px-5 py-3.5 text-ink-secondary dark:text-gray-300" dir="ltr">
                      {c.end_date ?? "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        onClick={() => confirm(`حذف کد «${c.code}»؟`) && remove.mutate(c.id)}
                        className="rounded-lg px-3 py-1.5 text-xs text-danger hover:bg-danger/10"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-muted">{filtered.length} کد تخفیف</p>
    </PanelShell>
  );
}

/** فرم ایجاد — فیلدهای کامل مطابق بک‌اند (code/type/value/min/limit/start/end) */
function DiscountCreatePanel({
  onBack,
  onSubmit,
  isPending,
}: {
  onBack: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
  isPending: boolean;
}) {
  const [form, setForm] = useState({
    code: "",
    type: "percentage",
    value: "",
    min_purchase_amount: "",
    usage_limit: "",
    start_date: "",
    end_date: "",
  });
  const [err, setErr] = useState<string | null>(null);

  const INPUT =
    "h-11 w-full rounded-xl border border-gray-200/80 bg-white/95 px-3 text-sm text-ink outline-none transition focus:border-brand/60 dark:border-white/10 dark:bg-zinc-900 dark:text-gray-200";
  const LABEL = "mb-1 block text-xs text-ink-secondary dark:text-gray-300";

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setErr(null);
        if (!form.code.trim() || !form.value) {
          setErr("کد و مقدار الزامی است");
          return;
        }
        try {
          await onSubmit({
            code: form.code.trim(),
            type: form.type,
            value: Number(form.value),
            min_purchase_amount: form.min_purchase_amount ? Number(form.min_purchase_amount) : null,
            usage_limit: form.usage_limit ? Number(form.usage_limit) : null,
            start_date: form.start_date || null,
            end_date: form.end_date || null,
          });
        } catch {
          setErr("ایجاد نشد — کد تکراری یا فیلدها نامعتبر است");
        }
      }}
      className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-ink dark:text-white">ایجاد کد تخفیف</h1>
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 items-center gap-2 rounded-xl border border-gray-200/80 px-4 text-xs font-bold text-ink-secondary transition hover:border-brand/40 hover:text-brand dark:border-white/10 dark:text-gray-300"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5m7-7l-7 7 7 7" />
          </svg>
          بازگشت
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <span className={LABEL}>کد تخفیف *</span>
          <input
            dir="ltr"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            placeholder="WELCOME10"
            className={INPUT + " num"}
          />
        </div>
        <div>
          <span className={LABEL}>نوع *</span>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value })}
            className={INPUT}
          >
            <option value="percentage">درصدی (٪)</option>
            <option value="fixed">مبلغ ثابت (تومان)</option>
          </select>
        </div>
        <div>
          <span className={LABEL}>{form.type === "percentage" ? "درصد تخفیف *" : "مبلغ تخفیف (تومان) *"}</span>
          <input
            dir="ltr"
            inputMode="numeric"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className={INPUT + " num"}
          />
        </div>
        <div>
          <span className={LABEL}>حداقل مبلغ خرید</span>
          <input
            dir="ltr"
            inputMode="numeric"
            value={form.min_purchase_amount}
            onChange={(e) => setForm({ ...form, min_purchase_amount: e.target.value })}
            className={INPUT + " num"}
          />
        </div>
        <div>
          <span className={LABEL}>سقف تعداد استفاده</span>
          <input
            dir="ltr"
            inputMode="numeric"
            value={form.usage_limit}
            onChange={(e) => setForm({ ...form, usage_limit: e.target.value })}
            className={INPUT + " num"}
          />
        </div>
        <div>
          <span className={LABEL}>تاریخ شروع</span>
          <input
            type="date"
            dir="ltr"
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            className={INPUT}
          />
        </div>
        <div>
          <span className={LABEL}>تاریخ انقضا</span>
          <input
            type="date"
            dir="ltr"
            value={form.end_date}
            onChange={(e) => setForm({ ...form, end_date: e.target.value })}
            className={INPUT}
          />
        </div>
      </div>

      {err && <p className="mt-3 text-sm text-danger">{err}</p>}

      <button
        type="submit"
        disabled={isPending}
        className="mt-4 h-12 w-full rounded-2xl bg-brand text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
      >
        {isPending ? "..." : "ایجاد کد تخفیف"}
      </button>
    </form>
  );
}
