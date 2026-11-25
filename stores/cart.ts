"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  /** شناسهٔ محصول — فقط برای لینک/علاقه‌مندی و نمایش */
  productId: number;
  /**
   * شناسهٔ تنوع (product_variations.id) — کلید واقعی خرید.
   *
   * چرا اجباری شد: چک‌اوت و موتور ارسال روی `product_variations.id` کار می‌کنند،
   * ولی سبد پیش‌تر `products.id` را نگه می‌داشت و همان را به‌عنوان
   * product_variation_id می‌فرستاد ⇒ یا خطای exists می‌گرفت یا (اگر شماره‌ها
   * تصادفاً معتبر بودند) وزن/فروشندهٔ تنوع دیگری قیمت‌گذاری می‌شد.
   */
  variationId: number;
  slug: string;
  title: string;
  price: number; // final unit price
  qty: number;
  image?: string;
}

/**
 * کلید یکتای خط سبد: تنوع. برای سبدهای ذخیره‌شدهٔ قبل از این تغییر
 * (`variationId` ندارد) به شناسهٔ محصول برمی‌گردیم تا UI نشکند.
 */
export const lineKey = (l: CartLine): number => l.variationId || l.productId;

/** خط سبد بدون qty — همان چیزی که به add() داده می‌شود */
export type CartInput = Omit<CartLine, "qty">;

interface CartState {
  lines: CartLine[];
  isOpen: boolean; // drawer visibility
  open: () => void;
  close: () => void;
  add: (line: CartInput, qty?: number) => void;
  remove: (key: number) => void;
  /** پر کردن variationId سبدهای قدیمی (که پیش از این تغییر ذخیره شده‌اند) */
  healVariation: (productId: number, variationId: number) => void;
  setQty: (key: number, qty: number) => void;
  clear: () => void;
  count: () => number;
  total: () => number;
}

/** Local cart (guest) — will be synced to Laravel /cart once logged in */
export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      isOpen: false,
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      add: (line, qty = 1) =>
        set((s) => {
          const key = lineKey({ ...line, qty } as CartLine);
          const existing = s.lines.find((l) => lineKey(l) === key);
          if (existing) {
            return {
              lines: s.lines.map((l) =>
                lineKey(l) === key ? { ...l, qty: l.qty + qty } : l,
              ),
            };
          }
          return { lines: [...s.lines, { ...line, qty }] };
        }),
      remove: (key) =>
        set((s) => ({ lines: s.lines.filter((l) => lineKey(l) !== key) })),
      healVariation: (productId, variationId) =>
        set((s) => ({
          lines: s.lines.map((l) =>
            l.productId === productId && !l.variationId
              ? { ...l, variationId }
              : l,
          ),
        })),
      setQty: (key, qty) =>
        set((s) => ({
          lines:
            qty <= 0
              ? s.lines.filter((l) => lineKey(l) !== key)
              : s.lines.map((l) => (lineKey(l) === key ? { ...l, qty } : l)),
        })),
      clear: () => set({ lines: [] }),
      count: () => get().lines.reduce((acc, l) => acc + l.qty, 0),
      total: () => get().lines.reduce((acc, l) => acc + l.qty * l.price, 0),
    }),
    { name: "shahre-sk-cart", partialize: (s) => ({ lines: s.lines }) },
  ),
);
