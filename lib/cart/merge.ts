import { findMatchingCartLine } from "@/lib/cart/match";
import { normalizeCartQuantity } from "@/lib/cart/normalize";
import type { CartLineItem } from "@/types/cart-client";

function mergeIntoList(
  list: CartLineItem[],
  item: CartLineItem
): CartLineItem[] {
  const existing = findMatchingCartLine(list, {
    productId: item.productId,
    slug: item.slug,
    lineId: item.lineId,
  });

  if (!existing) {
    return [...list, { ...item }];
  }

  const mergedLineId =
    item.lineId.length > existing.lineId.length ? item.lineId : existing.lineId;

  return list.map((row) =>
    row.lineId === existing.lineId
      ? {
          ...row,
          lineId: mergedLineId,
          quantity: normalizeCartQuantity(
            normalizeCartQuantity(row.quantity) +
              normalizeCartQuantity(item.quantity)
          ),
          unitPrice: item.unitPrice,
          variantLabel: item.variantLabel ?? row.variantLabel,
        }
      : row
  );
}

/**
 * ادغام سبد محلی و سرور — جمع تعداد خطوط مشترک
 */
export function mergeCartItems(
  local: CartLineItem[],
  server: CartLineItem[]
): CartLineItem[] {
  let merged = server.map((item) => ({ ...item }));

  for (const item of local) {
    merged = mergeIntoList(merged, item);
  }

  return merged;
}
