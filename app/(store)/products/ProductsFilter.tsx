"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Real filter sidebar per Figma (282px) + UX doc cement/gypsum filter spec (lines 237-264):
 * دسته‌بندی (tree from /shop/categories/tree) · برند · محدوده قیمت · فقط موجود · حذف فیلترها.
 * URL-driven (server filters) — no client fetch needed.
 */
const CATEGORIES = [
  { id: "", label: "همه محصولات" },
  { id: "1", label: "سیمان پورتلند" },
  { id: "2", label: "سیمان سفید" },
  { id: "3", label: "گچ ساختمانی" },
  { id: "4", label: "سفال و بلوک" },
];

const BRANDS = [
  { id: "", label: "همه برندها" },
  { id: "1", label: "ساوه" },
  { id: "2", label: "تهران" },
  { id: "3", label: "فیروزکوه" },
  { id: "4", label: "آبیک" },
  { id: "5", label: "سمنان (گچ)" },
];

export function ProductsFilter({
  sp,
}: {
  sp: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const [minPrice, setMinPrice] = useState(sp.min_price ?? "");
  const [maxPrice, setMaxPrice] = useState(sp.max_price ?? "");

  const patch = (p: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    Object.entries({ ...sp, ...p }).forEach(([k, v]) => {
      if (v) q.set(k, v);
    });
    q.delete("page");
    router.push(`/products${q.toString() ? `?${q}` : ""}`);
  };

  const applyPrice = () => {
    patch({
      min_price: minPrice || undefined,
      max_price: maxPrice || undefined,
      page: undefined,
    });
  };

  const hasAny = Object.entries(sp).some(
    ([k, v]) => v && k !== "sort" && k !== "page" && k !== "search",
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="border-b border-border-subtle/50 pb-4 pt-4 first:pt-0 last:border-0">
      <p className="mb-2.5 text-sm font-bold text-ink">{title}</p>
      {children}
    </div>
  );

  const Chip = ({
    active,
    onClick,
    children,
  }: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      onClick={onClick}
      className={cn(
        "block w-full rounded-lg px-3 py-2 text-right text-xs transition-colors",
        active ? "bg-brand/10 font-bold text-brand" : "text-ink-secondary hover:bg-surface-muted",
      )}
    >
      {children}
    </button>
  );

  return (
    <aside className="hidden w-[282px] shrink-0 lg:block">
      <div className="sticky top-32 rounded-2xl bg-white p-5 shadow-[0_1px_4px_rgba(112,112,143,0.12)]">
        <div className="mb-1 flex items-center justify-between">
          {hasAny && (
            <button
              onClick={() => router.push("/products")}
              className="text-[11px] font-bold text-danger hover:underline"
            >
              حذف همه
            </button>
          )}
          <p className="text-base font-bold text-ink">فیلترها</p>
        </div>

        <Section title="دسته‌بندی">
          {CATEGORIES.map((c) => (
            <Chip
              key={c.id}
              active={(sp.category_id ?? "") === c.id}
              onClick={() => patch({ category_id: c.id || undefined })}
            >
              {c.label}
            </Chip>
          ))}
        </Section>

        <Section title="برند">
          {BRANDS.map((b) => (
            <Chip
              key={b.id}
              active={(sp.brand_id ?? "") === b.id}
              onClick={() => patch({ brand_id: b.id || undefined })}
            >
              {b.label}
            </Chip>
          ))}
        </Section>

        <Section title="محدوده قیمت (تومان)">
          <div className="flex items-center gap-2">
            <input
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              dir="ltr"
              placeholder="تا"
              className="num h-10 w-full rounded-xl border border-border-subtle px-3 text-center text-xs outline-none focus:border-brand"
            />
            <span className="text-ink-faint">—</span>
            <input
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              dir="ltr"
              placeholder="از"
              className="num h-10 w-full rounded-xl border border-border-subtle px-3 text-center text-xs outline-none focus:border-brand"
            />
          </div>
          <button
            onClick={applyPrice}
            className="mt-2.5 h-10 w-full rounded-xl bg-field text-xs font-bold text-brand hover:bg-surface-lavender"
          >
            اعمال قیمت
          </button>
        </Section>

        <Section title="دسترسی سریع">
          <Chip
            active={sp.has_stock === "1"}
            onClick={() => patch({ has_stock: sp.has_stock === "1" ? undefined : "1" })}
          >
            فقط کالاهای موجود
          </Chip>
        </Section>
      </div>
    </aside>
  );
}
