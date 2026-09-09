import { normalizeCartQuantity, sanitizeCartItems } from "@/lib/cart/normalize";
import { buildCartLineId } from "@/lib/cart/storage";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import type { CartLineItem } from "@/types/cart-client";

/** سبد در حافظه وقتی DB غیرفعال است */
const memoryCarts = new Map<number, CartLineItem[]>();

function toLineItem(row: {
  id: number;
  quantity: number;
  product: {
    id: number;
    slug: string;
    nameFa: string;
    price: number;
    compareAtPrice: number | null;
    mainImage: string | null;
  };
}): CartLineItem {
  const unitPrice = row.product.price;
  const compareAt = row.product.compareAtPrice;
  return {
    lineId: buildCartLineId(row.product.id),
    productId: row.product.id,
    slug: row.product.slug,
    name: row.product.nameFa,
    image: row.product.mainImage ?? "/images/products/p1.png",
    unitPrice,
    compareAtUnitPrice:
      compareAt != null && compareAt > unitPrice ? compareAt : undefined,
    quantity: normalizeCartQuantity(row.quantity),
  };
}

export async function getCartItems(userId: number): Promise<CartLineItem[]> {
  if (!isDatabaseEnabled()) {
    return memoryCarts.get(userId) ?? [];
  }

  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { id: "asc" },
  });

  return rows.map(toLineItem);
}

export async function syncCartItems(
  userId: number,
  items: CartLineItem[]
): Promise<CartLineItem[]> {
  const safeItems = sanitizeCartItems(items);

  if (!isDatabaseEnabled()) {
    memoryCarts.set(userId, safeItems);
    return safeItems;
  }

  await prisma.$transaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { userId } });

    /** ادغام خطوط تکراری — unique (user_id, product_id) */
    const quantityByProductId = new Map<number, number>();

    for (const item of safeItems) {
      const product = await tx.product.findFirst({
        where: {
          OR: [{ id: item.productId }, { slug: item.slug }],
        },
      });

      if (!product) continue;

      const qty = normalizeCartQuantity(item.quantity);
      const prev = quantityByProductId.get(product.id) ?? 0;
      quantityByProductId.set(
        product.id,
        normalizeCartQuantity(prev + qty)
      );
    }

    for (const [productId, quantity] of quantityByProductId) {
      await tx.cartItem.upsert({
        where: {
          userId_productId: { userId, productId },
        },
        create: {
          userId,
          productId,
          quantity: normalizeCartQuantity(quantity),
        },
        update: {
          quantity: normalizeCartQuantity(quantity),
        },
      });
    }
  });

  return getCartItems(userId);
}
