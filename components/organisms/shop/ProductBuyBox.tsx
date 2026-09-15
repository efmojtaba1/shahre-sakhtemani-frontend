"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/cart";
import { formatPrice } from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

/**
 * باکس خرید صفحهٔ تکی محصول (جایگزین ردیف استاتیک فیگما).
 * - عمده‌فروشی: پیمایش بین «مقادیر مجاز ثبت‌شده در دیتابیس» (wholesale_steps) با فلش بالا/پایین — ورود دلخواه ممنوع.
 * - خرده‌فروشی: استپر − / + و ورود عدد دلخواه (۱ تا موجودی).
 */
export function ProductBuyBox({
  productId,
  slug,
  title,
  price,
  image,
  type,
  steps,
  stock,
}: {
  productId: number;
  slug: string;
  title: string;
  price: number;
  image?: string | null;
  type: "wholesale" | "retail";
  steps: number[];
  stock: number;
}) {
  const router = useRouter();
  const add = useCartStore((s) => s.add);
  const openCart = useCartStore((s) => s.open);

  const wholesale = type === "wholesale";
  const stepList = useMemo(() => {
    const s = [...new Set(steps.filter((n) => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
    return s.length ? s : [1];
  }, [steps]);

  // مقدار پیش‌فرض: کمترین مقدار مجاز (عمده) / ۱ (خرده)
  const [stepIdx, setStepIdx] = useState(0);
  const [qtyText, setQtyText] = useState(wholesale ? String(stepList[0]) : "1");
  const qty = wholesale ? stepList[Math.min(stepIdx, stepList.length - 1)] : Math.max(1, Number(qtyText) || 1);

  const maxQty = stock > 0 ? stock : Infinity;

  const bump = (d: 1 | -1) => {
    if (wholesale) {
      setStepIdx((i) => Math.min(stepList.length - 1, Math.max(0, i + d)));
    } else {
      const v = Math.max(1, Math.min(maxQty, (Number(qtyText) || 1) + d));
      setQtyText(String(v));
    }
  };

  const addLine = () => {
    add(
      { productId, slug, title, price, image: image ?? undefined },
      qty,
    );
    openCart();
  };

  const disabled = stock <= 0;

  return (
    <div className="sticky bottom-4 z-30 mt-4 rounded-2xl bg-white/95 p-3 shadow-lg backdrop-blur md:static md:bg-transparent md:p-0 md:shadow-none">
      <div className="flex items-center gap-4">
        {/* استپر تعداد */}
        {wholesale ? (
          <div className="flex items-center gap-2">
            {/* فلش بالا = مقدار مجاز بعدی (بزرگ‌تر) */}
            <button
              type="button"
              aria-label="مقدار بعدی"
              disabled={stepIdx >= stepList.length - 1}
              onClick={() => bump(1)}
              className={cn(
                "flex size-12 items-center justify-center rounded-xl bg-field text-ink-secondary transition-colors",
                stepIdx >= stepList.length - 1 ? "opacity-40" : "hover:bg-surface-lavender active:scale-95",
              )}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </button>
            <div className="flex h-12 w-28 flex-col items-center justify-center rounded-xl border border-brand/40 bg-white leading-none">
              <span className="num text-lg font-bold text-ink">{formatPrice(qty)}</span>
              <span className="mt-0.5 text-[9px] text-ink-muted">
                {stepList.length > 1 ? `${stepIdx + 1} از ${stepList.length}` : "مقدار ثابت"}
              </span>
            </div>
            {/* فلش پایین = مقدار مجاز قبلی */}
            <button
              type="button"
              aria-label="مقدار قبلی"
              disabled={stepIdx <= 0}
              onClick={() => bump(-1)}
              className={cn(
                "flex size-12 items-center justify-center rounded-xl bg-field text-ink-secondary transition-colors",
                stepIdx <= 0 ? "opacity-40" : "hover:bg-surface-lavender active:scale-95",
              )}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12l7 7 7-7" />
              </svg>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2" dir="ltr">
            <button
              type="button"
              aria-label="کاهش تعداد"
              disabled={qty <= 1}
              onClick={() => bump(-1)}
              className={cn(
                "flex size-12 items-center justify-center rounded-xl bg-field text-2xl text-ink-secondary transition-colors",
                qty <= 1 ? "opacity-40" : "hover:bg-surface-lavender active:scale-95",
              )}
            >
              −
            </button>
            <input
              aria-label="تعداد"
              dir="ltr"
              inputMode="numeric"
              value={qtyText}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, "").replace(/^0+(?=\d)/, "");
                const v = Math.min(maxQty, Number(digits) || 1);
                setQtyText(digits ? String(v) : "");
              }}
              onBlur={() => {
                if (!qtyText || Number(qtyText) < 1) setQtyText("1");
              }}
              className="num h-12 w-24 rounded-xl border border-brand/40 bg-white text-center text-lg font-bold outline-none focus:border-brand"
            />
            <button
              type="button"
              aria-label="افزایش تعداد"
              disabled={qty >= maxQty}
              onClick={() => bump(1)}
              className={cn(
                "flex size-12 items-center justify-center rounded-xl bg-field text-2xl text-ink-secondary transition-colors",
                qty >= maxQty ? "opacity-40" : "hover:bg-surface-lavender active:scale-95",
              )}
            >
              +
            </button>
          </div>
        )}

        {/* افزودن به سبد */}
        <button
          type="button"
          onClick={disabled ? () => router.push("/contact") : addLine}
          className={cn(
            "flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-base font-bold text-white transition-all",
            disabled ? "bg-ink-faint" : "bg-brand hover:bg-brand-dark active:scale-[0.99]",
          )}
        >
          {disabled ? "ناموجود" : "افزودن به سبد خرید"}
          {!disabled && <span className="text-xl">+</span>}
        </button>
      </div>
      {wholesale && (
        <p className="mt-2 px-1 text-[11px] text-ink-muted">
          خرید عمده فقط بر اساس مقادیر قابل‌سفارش کارخانه امکان‌پذیر است.
        </p>
      )}
    </div>
  );
}
