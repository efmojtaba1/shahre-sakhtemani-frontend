import { normalizeCartQuantity } from "@/lib/cart/normalize";
import { buildCartLineId } from "@/lib/cart/normalize";
import type { CartLineItem } from "@/types/cart-client";

export type CartLineMatchInput = {
  productId: number;
  slug: string;
  attributes?: Record<string, number>;
  lineId?: string;
};

function matchesCartProduct(
  item: CartLineItem,
  input: CartLineMatchInput
): boolean {
  if (item.productId === input.productId) return true;
  return item.slug === input.slug;
}

/**
 * یافتن خط موجود سبد — همان محصول با/بدون ویژگی‌های پیش‌فرض
 */
export function findMatchingCartLine(
  items: CartLineItem[],
  input: CartLineMatchInput
): CartLineItem | undefined {
  const baseLineId = String(input.productId);
  const targetLineId =
    input.lineId ?? buildCartLineId(input.productId, input.attributes);

  const exact = items.find(
    (item) => item.lineId === targetLineId && matchesCartProduct(item, input)
  );
  if (exact) return exact;

  const hasAttrSuffix = targetLineId !== baseLineId;

  if (hasAttrSuffix) {
    const baseLine = items.find(
      (item) =>
        matchesCartProduct(item, input) && item.lineId === baseLineId
    );
    if (baseLine) return baseLine;
  }

  if (!hasAttrSuffix) {
    const baseLine = items.find(
      (item) =>
        matchesCartProduct(item, input) && item.lineId === baseLineId
    );
    if (baseLine) return baseLine;

    const sameProduct = items.filter((item) => matchesCartProduct(item, input));
    if (sameProduct.length === 1) return sameProduct[0];
  }

  return undefined;
}

/**
 * ادغام خطوط تکراری ذخیره‌شده — مثلاً افزودن از کارت و صفحه محصول
 */
export function dedupeCartItems(items: CartLineItem[]): CartLineItem[] {
  let result: CartLineItem[] = [];

  for (const item of items) {
    const existing = findMatchingCartLine(result, {
      productId: item.productId,
      slug: item.slug,
      lineId: item.lineId,
    });

    if (!existing) {
      result.push({ ...item });
      continue;
    }

    const mergedLineId =
      item.lineId.length > existing.lineId.length ? item.lineId : existing.lineId;

    result = result.map((row) =>
      row.lineId === existing.lineId
        ? {
            ...row,
            lineId: mergedLineId,
            productId: item.productId,
            slug: item.slug,
            name: item.name || row.name,
            image: item.image || row.image,
            unitPrice: item.unitPrice,
            compareAtUnitPrice: item.compareAtUnitPrice ?? row.compareAtUnitPrice,
            inFlashSale: item.inFlashSale ?? row.inFlashSale,
            variantLabel: item.variantLabel ?? row.variantLabel,
            quantity: normalizeCartQuantity(
              normalizeCartQuantity(row.quantity) +
                normalizeCartQuantity(item.quantity)
            ),
          }
        : row
    );
  }

  return result;
}
