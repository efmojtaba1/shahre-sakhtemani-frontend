import type { CartLineItem } from "@/types/cart-client";

/** حداکثر تعداد مجاز هر خط سبد */
export const MAX_CART_LINE_QUANTITY = 99;

/**
 * تعداد معتبر سبد — جلوگیری از الحاق رشته‌ای (مثلاً 75 + "698…" → 75698…)
 */
export function normalizeCartQuantity(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_CART_LINE_QUANTITY);
}

export function sanitizeCartLineItem(
  item: Partial<CartLineItem> & { lineId?: string; productId?: unknown }
): CartLineItem | null {
  const productId = Math.floor(Number(item.productId));
  if (!Number.isFinite(productId) || productId < 1) return null;
  if (!item.lineId || typeof item.slug !== "string" || !item.slug) return null;
  if (typeof item.name !== "string" || !item.name) return null;

  const unitPrice = Number(item.unitPrice);
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return null;

  const compareAt = item.compareAtUnitPrice;
  const compareAtUnitPrice =
    compareAt != null && Number.isFinite(Number(compareAt))
      ? Number(compareAt)
      : undefined;

  return {
    lineId: String(item.lineId),
    productId,
    slug: item.slug,
    name: item.name,
    image:
      typeof item.image === "string" && item.image
        ? item.image
        : "/images/products/p1.png",
    unitPrice,
    compareAtUnitPrice,
    inFlashSale: item.inFlashSale === true ? true : undefined,
    quantity: normalizeCartQuantity(item.quantity),
    variantLabel:
      typeof item.variantLabel === "string" ? item.variantLabel : undefined,
  };
}

export function sanitizeCartItems(items: unknown): CartLineItem[] {
  if (!Array.isArray(items)) return [];
  const out: CartLineItem[] = [];
  for (const raw of items) {
    const row = sanitizeCartLineItem(
      raw as Partial<CartLineItem> & { lineId?: string; productId?: unknown }
    );
    if (row) out.push(row);
  }
  return out;
}

/**
 * ساخت lineId یکتا (از storage به normalize منتقل شد تا import cycle سبد شکسته شود)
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
