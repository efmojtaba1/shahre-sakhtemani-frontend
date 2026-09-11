"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { FilterOptions, FilterAttribute } from "@/lib/api/filters";

/**
 * فیلتر پیشرفته محصولات — دقیقاً طرح فیگما (Frame 675):
 * کارت سفید + عنوان با آیکون اسلایدر + خط جداکننده
 * محدوده قیمت (از/تا + اسلایدر آبی) · سوییچ‌ها (موجود/تخفیف/ارسال سریع/ارسال رایگان)
 * آکاردئون‌های برند/عیار/نوع/وزن — هر گزینه با چک‌باکس تیک می‌خورد و فیلتر می‌شود.
 * URL-driven — سرور واقعی فیلتر می‌کند (brand_id چندتایی · attribute_values گروهی · وزن).
 */

const ATTR_LABELS: Record<string, string> = {
  grade: "عیار",
  type: "نوع",
  weight: "وزن",
};

function attrTitle(a: FilterAttribute): string {
  return ATTR_LABELS[a.name?.toLowerCase?.() ?? ""] ?? a.name ?? "ویژگی";
}

export function ProductsFilter({
  sp,
  options,
}: {
  sp: Record<string, string | undefined>;
  options: FilterOptions | null;
}) {
  const router = useRouter();
  const [minPrice, setMinPrice] = useState(sp.min_price ?? "");
  const [maxPrice, setMaxPrice] = useState(sp.max_price ?? "");
  const [open, setOpen] = useState<Record<string, boolean>>({ brand: true });

  const patch = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    Object.entries({ ...sp, ...p }).forEach(([k, v]) => {
      if (v) q.set(k, v);
    });
    q.delete("page");
    router.push(`/products${q.toString() ? `?${q}` : ""}`);
  };

  const applyPrice = () => {
    patch({ min_price: minPrice || undefined, max_price: maxPrice || undefined, page: undefined });
  };

  const hasAny = Object.entries(sp).some(
    ([k, v]) => v && !["sort", "page", "search"].includes(k),
  );

  // ── چندانتخابی برند — brand_id=1,3
  const selectedBrands = (sp.brand_id ?? "").split(",").filter(Boolean);
  const toggleBrand = (id: number) => {
    const next = selectedBrands.includes(String(id))
      ? selectedBrands.filter((b) => b !== String(id))
      : [...selectedBrands, String(id)];
    patch({ brand_id: next.join(",") || undefined, page: undefined });
  };

  // ── چندانتخابی ویژگی‌ها — هر ویژگی یک گروه: attribute_values=1,2|5,6
  // گروه‌بندی: هر attribute id → رشته مقادیر انتخاب‌شده‌اش
  const groups = (sp.attribute_values ?? "").split("|").filter(Boolean);
  const selectedAttr = new Set(groups.flatMap((g) => g.split(",").filter(Boolean)));
  const toggleValue = (valueId: number) => {
    const s = String(valueId);
    const next = new Set(selectedAttr);
    if (next.has(s)) next.delete(s);
    else next.add(s);
    // بازسازی گروه‌ها بر اساس attribute واقعی هر مقدار
    if (options) {
      const byAttr = new Map<number, string[]>();
      next.forEach((vid) => {
        for (const a of options.attributes) {
          if (a.values.some((v) => v.id === Number(vid))) {
            byAttr.set(a.id, [...(byAttr.get(a.id) ?? []), vid]);
            break;
          }
        }
      });
      const encoded = [...byAttr.values()].map((ids) => ids.join(",")).filter(Boolean).join("|");
      patch({ attribute_values: encoded || undefined, page: undefined });
    }
  };

  // ── وزن: بازه از لیست مقادیر ویژگی «وزن» (اگر بک‌اند attribute وزن دارد) یا ورودی دستی
  const hasWeightInput = !sp.min_weight && !sp.max_weight;

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="border-b border-border-subtle/60 py-4 last:border-0">
      <p className="mb-3 text-sm font-bold text-ink">{title}</p>
      {children}
    </div>
  );

  const Check = ({ checked, label, onClick }: { checked: boolean; label: string; onClick: () => void }) => (
    <button onClick={onClick} className="flex w-full items-center gap-2.5 py-1.5 text-right">
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
          checked ? "border-brand bg-brand" : "border-border-strong bg-white",
        )}
      >
        {checked && (
          <svg viewBox="0 0 12 12" className="size-3 text-white" fill="none">
            <path d="M2 6.5 4.7 9 10 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className={cn("text-xs", checked ? "font-bold text-ink" : "text-ink-secondary")}>{label}</span>
    </button>
  );

  const Accordion = ({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) => (
    <div className="border-b border-border-subtle/60 last:border-0">
      <button
        onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))}
        className="flex w-full items-center justify-between py-4"
      >
        <span className="flex items-center gap-2 text-sm font-bold text-ink">
          {title}
          {count > 0 && <span className="num rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-bold text-brand">{count}</span>}
        </span>
        <svg
          viewBox="0 0 16 16"
          className={cn("size-4 text-ink-secondary transition-transform", open[id] && "rotate-180")}
          fill="none"
        >
          <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open[id] && <div className="pb-3">{children}</div>}
    </div>
  );

  return (
    <aside className="hidden w-[282px] shrink-0 lg:block">
      <div className="sticky top-32 rounded-2xl bg-white p-5 shadow-[0_1px_4px_rgba(112,112,143,0.12)]">
        {/* هدر با آیکون اسلایدر — طرح فیگما */}
        <div className="flex items-center justify-between border-b border-border-subtle/60 pb-4">
          {hasAny ? (
            <button onClick={() => router.push("/products")} className="text-[11px] font-bold text-danger hover:underline">
              حذف فیلترها
            </button>
          ) : <span />}
          <p className="flex items-center gap-2 text-base font-bold text-ink">
            فیلتر پیشرفته محصولات
            <svg viewBox="0 0 20 20" className="size-5 text-brand" fill="none">
              <path d="M3 6h14M6 10h8M8.5 14h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </p>
        </div>

        {/* محدوده قیمت + اسلایدر — طرح فیگما */}
        <Section title="محدوده قیمت">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-ink-secondary">
              از : <span className="num font-bold text-ink">{minPrice ? Number(minPrice).toLocaleString("en") : "۰"}</span> تومان
            </span>
          </div>
          <div className="mb-4 flex items-center justify-end text-xs">
            <span className="text-ink-secondary">
              تا : <span className="num font-bold text-ink">{maxPrice ? Number(maxPrice).toLocaleString("en") : "۲۴۵,۰۰۰"}</span> تومان
            </span>
          </div>
          {/* اسلایدر دوطرفه ساده: دو ورودی range */}
          <div className="relative h-6">
            <div className="absolute top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-field" />
            <div
              className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand"
              style={{
                right: `${Math.min(95, (Number(minPrice) / 250000) * 100)}%`,
                left: `${100 - Math.min(100, Math.max(5, (Number(maxPrice || 245000) / 250000) * 100))}%`,
              }}
            />
            <input
              type="range" min={0} max={250000} step={5000}
              value={minPrice || 0}
              onChange={(e) => setMinPrice(e.target.value)}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow"
              aria-label="حداقل قیمت"
            />
            <input
              type="range" min={0} max={250000} step={5000}
              value={maxPrice || 245000}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-brand [&::-webkit-slider-thumb]:shadow"
              aria-label="حداکثر قیمت"
            />
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-ink-muted">
            <span>ارزان‌ترین</span>
            <span>گران‌ترین</span>
          </div>
          <button
            onClick={applyPrice}
            className="mt-3 h-10 w-full rounded-xl bg-field text-xs font-bold text-brand hover:bg-surface-lavender"
          >
            اعمال قیمت
          </button>
        </Section>

        {/* سوییچ‌ها — طرح فیگما */}
        <Section title="">
          <div className="space-y-3.5">
            {([
              ["فقط محصولات دارای موجودی", "has_stock", "1"],
              ["فقط محصولات دارای تخفیف", "has_discount", "1"],
              ["ارسال سریع", "fast_shipping", "1"],
              ["ارسال رایگان", "free_shipping", "1"],
            ] as const).map(([label, key, val]) => (
              <button
                key={key}
                onClick={() => patch({ [key]: sp[key] === val ? undefined : val, page: undefined })}
                className="flex w-full items-center justify-between"
              >
                <span className={cn("text-xs", sp[key] === val ? "font-bold text-ink" : "text-ink-secondary")}>{label}</span>
                <span
                  className={cn(
                    "relative h-6 w-11 rounded-full transition-colors",
                    sp[key] === val ? "bg-brand" : "bg-gray-200",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                      sp[key] === val ? "start-0.5" : "start-[22px]",
                    )}
                  />
                </span>
              </button>
            ))}
          </div>
        </Section>

        {/* برند — چک‌باکس چندانتخابی */}
        {options && options.brands.length > 0 && (
          <Accordion id="brand" title="برند" count={selectedBrands.length}>
            {options.brands.map((b) => (
              <Check
                key={b.id}
                checked={selectedBrands.includes(String(b.id))}
                label={b.name}
                onClick={() => toggleBrand(b.id)}
              />
            ))}
          </Accordion>
        )}

        {/* عیار / نوع / وزن — آکاردئون هر ویژگی با چک‌باکس */}
        {options &&
          options.attributes
            .filter((a) => a.values.length > 0)
            .map((a) => {
              const id = `attr-${a.id}`;
              const count = a.values.filter((v) => selectedAttr.has(String(v.id))).length;
              return (
                <Accordion key={a.id} id={id} title={attrTitle(a)} count={count}>
                  {a.values.map((v) => (
                    <Check
                      key={v.id}
                      checked={selectedAttr.has(String(v.id))}
                      label={v.name}
                      onClick={() => toggleValue(v.id)}
                    />
                  ))}
                </Accordion>
              );
            })}

        {/* وزن دستی (اگر attribute وزن در بک‌اند تعریف نشده باشد) */}
        {options && !options.attributes.some((a) => attrTitle(a) === "وزن") && (
          <Accordion id="weight" title="وزن" count={sp.min_weight || sp.max_weight ? 1 : 0}>
            <div className="flex items-center gap-2">
              <input
                value={sp.max_weight ?? ""}
                onChange={(e) => patch({ max_weight: e.target.value.replace(/\D/g, "") || undefined, page: undefined })}
                inputMode="numeric" dir="ltr" placeholder="تا (گرم)"
                className="num h-10 w-full rounded-xl border border-border-subtle px-3 text-center text-xs outline-none focus:border-brand"
              />
              <span className="text-ink-faint">—</span>
              <input
                value={sp.min_weight ?? ""}
                onChange={(e) => patch({ min_weight: e.target.value.replace(/\D/g, "") || undefined, page: undefined })}
                inputMode="numeric" dir="ltr" placeholder="از (گرم)"
                className="num h-10 w-full rounded-xl border border-border-subtle px-3 text-center text-xs outline-none focus:border-brand"
              />
            </div>
          </Accordion>
        )}
      </div>
    </aside>
  );
}
