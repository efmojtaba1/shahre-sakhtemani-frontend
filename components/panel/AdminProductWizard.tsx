"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/panel/PanelKit";
import { AdminProductMediaPanel } from "@/components/panel/AdminProductMediaPanel";
import { adminApi } from "@/lib/api/admin";
import { formatPriceInput } from "@/lib/design-tokens";

/**
 * AdminProductWizard — الگوی کافیشاپ AdminProductForm:
 * فرم تمام‌صفحه با تب‌های شماره‌دار: ۱ مشخصات · ۲ دسته‌بندی · ۳ تصاویر · ۴ ثبت.
 * دارک/لایت · در حالت ویرایش: بج وضعیت + تب تصاویر فعال.
 */

const TAB_ACTIVE = "bg-brand/15 text-white font-bold";
const TAB_IDLE = "bg-white/5 text-zinc-300 hover:bg-white/10";

const INPUT =
  "h-12 w-full rounded-2xl border border-gray-200/80 bg-white/95 px-4 text-sm text-ink outline-none transition focus:border-brand/60 focus:shadow-[inset_0_0_0_2px_rgba(90,87,214,0.3)] dark:border-white/10 dark:bg-zinc-800/95 dark:text-gray-200";
const LABEL = "mb-1.5 block text-sm text-ink-secondary dark:text-gray-300";

const TABS = [
  { id: 1, label: "مشخصات" },
  { id: 2, label: "دسته‌بندی و برند" },
  { id: 3, label: "تصاویر" },
  { id: 4, label: "ثبت نهایی" },
];

export function AdminProductWizard({
  mode,
  productId,
}: {
  mode: "create" | "edit";
  productId?: number;
}) {
  const router = useRouter();
  const qc = useQueryClient();
  const isEdit = mode === "edit";

  const [tab, setTab] = useState(1);
  const [form, setForm] = useState({
    name: "",
    price: "",
    description: "",
    category_id: "",
    brand_id: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<number | null>(productId ?? null);

  // load for edit
  const existing = useQuery({
    queryKey: ["admin-product", productId],
    queryFn: () => adminApi.products.single(productId!),
    enabled: isEdit && productId != null,
  });

  // پر کردن فرم از دادهٔ سرور در حالت ویرایش — در فاز رندر (جایگزین effect قبلی)
  const [prevEditSync, setPrevEditSync] = useState<{
    data: unknown;
    isEdit: boolean;
    productId: number | undefined;
  } | null>(null);
  if (
    prevEditSync?.data !== existing.data ||
    prevEditSync?.isEdit !== isEdit ||
    prevEditSync?.productId !== productId
  ) {
    setPrevEditSync({ data: existing.data, isEdit, productId });
    if (isEdit && existing.data) {
      const p = existing.data.data as Record<string, unknown>;
      setForm({
        name: String(p.name ?? p.title ?? ""),
        price: String(p.price ?? ""),
        description: String(p.description ?? ""),
        category_id: String(p.category_id ?? ""),
        brand_id: String(p.brand_id ?? ""),
      });
      setSavedId(productId ?? null);
    }
  }

  const save = useMutation({
    mutationFn: async (): Promise<void> => {
      const payload = {
        name: form.name,
        price: Number(form.price.replace(/,/g, "")),
        description: form.description,
        ...(form.category_id ? { category_id: Number(form.category_id) } : {}),
        ...(form.brand_id ? { brand_id: Number(form.brand_id) } : {}),
      };
      if (isEdit && savedId) {
        await adminApi.products.update(savedId, payload);
        return;
      }
      const res = await adminApi.products.create(payload);
      const created = res as unknown as { data?: { id?: number } };
      const id = created?.data?.id;
      if (id) setSavedId(id);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      if (!isEdit && savedId) setTab(3); // بعد از ساخت، برو به تصاویر
      else setTab(4);
    },
    onError: () => setFormError("ذخیره نشد — فیلدها را چک کنید"),
  });

  const canGoStep2 = form.name.trim() !== "" && form.price.trim() !== "";
  const canSubmit = form.name.trim() !== "" && form.price.trim() !== "";

  /** الگوی کافیشاپ: محصول بلافاصله بعد از گام ۱ ساخته می‌شود تا تصاویر از گام ۳
      بلافاصله آپلود شوند (بدون نیاز به «ثبت نهایی» اول). */
  const ensureProduct = useMutation({
    mutationFn: async (): Promise<number> => {
      if (isEdit && savedId) return savedId;
      if (savedId) return savedId;
      const payload = {
        name: form.name,
        price: Number(form.price.replace(/,/g, "")),
        description: form.description,
        ...(form.category_id ? { category_id: Number(form.category_id) } : {}),
        ...(form.brand_id ? { brand_id: Number(form.brand_id) } : {}),
      };
      const res = await adminApi.products.create(payload);
      const created = res as unknown as { data?: { id?: number } };
      const id = created?.data?.id;
      if (!id) throw new Error("id missing");
      setSavedId(id);
      qc.invalidateQueries({ queryKey: ["admin-products"] });
      return id;
    },
  });

  const goNext = async () => {
    if (tab === 1) {
      setFormError(null);
      try {
        await ensureProduct.mutateAsync();
      } catch {
        setFormError("ساخت محصول ناموفق بود — فیلدها را چک کنید");
        return;
      }
      setTab(2);
      return;
    }
    setTab((t) => Math.min(4, t + 1));
  };

  const tabNav = (
    <nav className="flex shrink-0 items-center gap-2 px-1 pb-0" aria-label="مراحل فرم محصول">
      {TABS.map((t, idx) => (
        <div key={t.id} className="flex flex-1 items-center gap-2">
          {idx > 0 && <span className="h-4 w-px shrink-0 bg-gray-200 dark:bg-white/10" aria-hidden />}
          <button
            type="button"
            onClick={() => setTab(t.id)}
            aria-current={tab === t.id ? "step" : undefined}
            className={`flex-1 cursor-pointer rounded-xl py-2 text-center text-sm transition-all ${
              tab === t.id ? TAB_ACTIVE : TAB_IDLE
            }`}
          >
            <span className="hidden lg:inline">{t.id}. </span>
            {t.label}
          </button>
        </div>
      ))}
      {isEdit && savedId && (
        <>
          <span className="h-4 w-px shrink-0 bg-gray-200 dark:bg-white/10" aria-hidden />
          <div className="flex flex-1 items-center justify-center">
            <StatusBadge status="ACTIVE" />
          </div>
        </>
      )}
    </nav>
  );

  const summaryRows: [string, string][] = [
    ["نام محصول", form.name || "—"],
    ["قیمت", form.price ? `${Number(form.price.replace(/,/g, "")).toLocaleString("en-US")} تومان` : "—"],
    ["دسته‌بندی (ID)", form.category_id || "—"],
    ["برند (ID)", form.brand_id || "—"],
    ["توضیحات", form.description ? form.description.slice(0, 80) + "…" : "—"],
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800">
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-5">
        <h1 className="text-lg font-bold text-ink dark:text-white">
          {isEdit ? "ویرایش محصول" : "ایجاد محصول جدید"}
        </h1>
        <button
          type="button"
          onClick={() => router.push("/admin/products")}
          className="flex h-10 items-center gap-2 rounded-xl border border-gray-200/80 px-4 text-xs font-bold text-ink-secondary transition hover:border-brand/40 hover:text-brand dark:border-white/10 dark:text-gray-300"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5m7-7l-7 7 7 7" />
          </svg>
          بازگشت
        </button>
      </div>

      <div className="px-5 pb-5 pt-3">
        {tabNav}

        <div className="min-h-[20rem] px-1 py-5">
          {/* ── گام ۱: مشخصات ── */}
          {tab === 1 && (
            <div className="space-y-4">
              <label className="block">
                <span className={LABEL}>نام محصول *</span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="مثلاً سیمان پورتلند تیپ ۲ تهران"
                  className={INPUT}
                />
              </label>
              <label className="block">
                <span className={LABEL}>قیمت (تومان) *</span>
                <input
                  dir="ltr"
                  inputMode="numeric"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: formatPriceInput(e.target.value, "fa") })}
                  className={INPUT + " num"}
                />
              </label>
              <label className="block">
                <span className={LABEL}>توضیحات</span>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={INPUT + " h-auto py-3"}
                />
              </label>
            </div>
          )}

          {/* ── گام ۲: دسته‌بندی و برند ── */}
          {tab === 2 && (
            <div className="space-y-4">
              <label className="block">
                <span className={LABEL}>شناسه دسته‌بندی</span>
                <input
                  dir="ltr"
                  inputMode="numeric"
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className={INPUT + " num"}
                />
              </label>
              <label className="block">
                <span className={LABEL}>شناسه برند</span>
                <input
                  dir="ltr"
                  inputMode="numeric"
                  value={form.brand_id}
                  onChange={(e) => setForm({ ...form, brand_id: e.target.value })}
                  className={INPUT + " num"}
                />
              </label>
              <p className="rounded-xl bg-surface-muted px-4 py-3 text-xs leading-6 text-ink-muted dark:bg-zinc-900">
                برای انتخاب بصری، از صفحه‌های «دسته‌بندی‌ها» و «برندها» شناسه‌ها را کپی کنید. (انتخابگر بصری در نسخه بعدی)
              </p>
            </div>
          )}

          {/* ── گام ۳: تصاویر ── */}
          {tab === 3 && (
            savedId ? (
              <AdminProductMediaPanel productId={savedId} />
            ) : (
              <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-ink-muted dark:bg-zinc-900">
                برای افزودن تصاویر، ابتدا گام ۱ را تکمیل و «مرحله بعد» را بزنید.
              </p>
            )
          )}

          {/* ── گام ۴: ثبت ── */}
          {tab === 4 && (
            <div className="space-y-4">
              <dl className="divide-y divide-gray-100 dark:divide-white/10">
                {summaryRows.map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-3">
                    <dt className="shrink-0 text-sm text-ink-muted">{label}</dt>
                    <dd className="text-sm font-medium text-ink dark:text-gray-200 sm:text-end">{value}</dd>
                  </div>
                ))}
              </dl>
              {formError && <p className="text-sm text-danger">{formError}</p>}
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  save.mutate();
                }}
                disabled={save.isPending || !canSubmit}
                className="h-12 w-full rounded-2xl bg-success text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {save.isPending ? "..." : "ذخیره نهایی تغییرات"}
              </button>
              {savedId && !isEdit && (
                <p className="text-center text-xs text-success">
                  ✓ محصول با شناسه {savedId} ساخته شد — تصاویر در گام ۳ متصل شدند
                </p>
              )}
              {!canSubmit && (
                <p className="text-center text-xs text-ink-muted">نام و قیمت الزامی است</p>
              )}
            </div>
          )}
        </div>

        {/* step nav footer */}
        <div className="flex items-center justify-between border-t border-gray-100 pt-4 dark:border-white/10">
          <button
            type="button"
            onClick={() => setTab((t) => Math.max(1, t - 1))}
            disabled={tab === 1}
            className="rounded-xl bg-white/5 px-5 py-2 text-xs font-bold text-zinc-300 transition hover:bg-white/10 disabled:opacity-40"
          >
            مرحله قبل
          </button>
          {tab < 4 && (
            <button
              type="button"
              onClick={() => {
                if (tab === 1) { goNext(); return; }
                setTab((t) => Math.min(4, t + 1));
              }}
              disabled={(tab === 1 && (!canGoStep2 || ensureProduct.isPending))}
              className="rounded-xl bg-brand px-5 py-2 text-xs font-bold text-white transition hover:bg-brand-dark disabled:opacity-40"
            >
              {tab === 1 && ensureProduct.isPending ? "در حال ساخت محصول..." : "مرحله بعد"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
