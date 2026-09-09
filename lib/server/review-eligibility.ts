import { isDatabaseEnabled, prisma } from "@/lib/prisma";

const PURCHASED_STATUSES = ["processing", "shipped", "delivered"] as const;

/** دمو: مشتری id=1 محصول ۱ را خریده */
const MOCK_PURCHASED: Record<number, number[]> = {
  1: [1],
};

/**
 * آیا کاربر این محصول را در سفارش غیرلغوش خریده است؟
 */
export async function userCanReviewProduct(
  userId: number,
  productId: number
): Promise<boolean> {
  if (isDatabaseEnabled()) {
    const item = await prisma.orderItem.findFirst({
      where: {
        productId,
        order: {
          userId,
          status: { in: [...PURCHASED_STATUSES] },
        },
      },
    });
    return item != null;
  }

  return MOCK_PURCHASED[userId]?.includes(productId) ?? false;
}
