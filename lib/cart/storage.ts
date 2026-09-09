import { dedupeCartItems } from "@/lib/cart/match";
import { sanitizeCartItems } from "@/lib/cart/normalize";
import type { CartLineItem } from "@/types/cart-client";

const CART_STORAGE_KEY = "golden_coffee_cart";
/**
 * پرچم «سبد مهمان کثیف» — فقط وقتی کاربر لاگین‌نشده سبد را تغییر دهد set می‌شود.
 * ادغام سبد محلی با سرور را به همین شرط محدود می‌کند تا در ورود مجدد پس از خروج،
 * تعداد خطوط مشترک به‌اشتباه جمع زده نشود (جلوگیری از دوبرابر شدن سبد).
 */
const CART_GUEST_DIRTY_KEY = "golden_coffee_cart_guest_dirty";

/**
 * خواندن سبد از localStorage
 */
export function loadCartFromStorage(): CartLineItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return dedupeCartItems(sanitizeCartItems(parsed));
  } catch {
    return [];
  }
}

/**
 * ذخیره سبد در localStorage
 */
export function saveCartToStorage(items: CartLineItem[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

/**
 * آیا سبد محلی پس از آخرین همگام‌سازی با سرور تغییر کرده است؟
 * فقط برای کاربر مهمان معنی دارد — یعنی آیا نیاز به ادغام با سبد سرور هست.
 */
export function isCartGuestDirty(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(CART_GUEST_DIRTY_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * نشانه‌گذاری سبد مهمان به‌عنوان تغییر‌یافته (dirty).
 */
export function markCartGuestDirty(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CART_GUEST_DIRTY_KEY, "1");
  } catch {
    /* ignore */
  }
}

/**
 * نشانه‌گذاری سبد به‌عنوان همگام‌شده — پاک‌سازی پرچم dirty.
 */
export function clearCartGuestDirty(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CART_GUEST_DIRTY_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * ساخت lineId یکتا
 */
export function buildCartLineId(
  productId: number,
  attributes?: Record<string, number>
): string {
  const attrKey = attributes
    ? Object.entries(attributes)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}:${v}`)
        .join("|")
    : "";
  return `${productId}${attrKey ? `-${attrKey}` : ""}`;
}

/**
 * پاک‌سازی کامل سبد محلی — برای خروج کاربر یا اتمام سفارش.
 * سبد سرور دست‌نخورده می‌ماند؛ این تابع فقط دادهٔ محلی را پاک می‌کند.
 */
export function clearCartFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
    localStorage.removeItem(CART_GUEST_DIRTY_KEY);
  } catch {
    /* ignore */
  }
}
