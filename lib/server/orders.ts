import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { syncCartItems } from "@/lib/server/cart";
import {
  MOCK_USER_ORDER_DETAILS,
  MOCK_USER_ORDERS,
  type MockOrderRow,
} from "@/data/mock-panel-data";
import type {
  CheckoutBody,
  CheckoutItemInput,
  OrderDetailDto,
} from "@/types/order";
import type { OrderStatus } from "@/types/models";
import { formatShippingAddress } from "@/lib/iran-locations/format";
import {
  incrementDiscountCodeUsage,
  validateCouponForCheckout,
} from "@/lib/server/discount-codes";

export type { CheckoutBody } from "@/types/order";

const SHIPPING_FEES: Record<string, number> = {
  post: 45000,
  local: 25000,
};

const memoryOrders = new Map<number, MockOrderRow[]>();
const memoryOrderDetails = new Map<string, OrderDetailDto & { delivery_confirmation_code?: string }>();

for (const row of MOCK_USER_ORDERS) {
  const extra = MOCK_USER_ORDER_DETAILS[row.order_number];
  if (!extra) continue;
  memoryOrderDetails.set(row.order_number, {
    ...row,
    items: extra.items,
    shipping_method: extra.shipping_method ?? null,
    shipping_fee: extra.shipping_fee,
    recipient_name: extra.recipient_name ?? null,
    recipient_mobile: extra.recipient_mobile ?? null,
    shipping_address: extra.shipping_address ?? null,
    shipping_province: extra.shipping_province ?? null,
    shipping_city: extra.shipping_city ?? null,
    delivery_confirmation_code: extra.delivery_confirmation_code,
  });
}

function generateOrderNumber(): string {
  const y = new Date().getFullYear() % 100 + 1380;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `GC-${y}-${rand}`;
}

function demoOrdersForUser(userId: number): MockOrderRow[] {
  return memoryOrders.get(userId) ?? MOCK_USER_ORDERS;
}

function demoOrderDetail(
  userId: number,
  orderNumber: string
): OrderDetailDto | null {
  const detail = memoryOrderDetails.get(orderNumber);
  if (detail) {
    const { delivery_confirmation_code: _code, ...publicDetail } = detail;
    return publicDetail;
  }
  const row = demoOrdersForUser(userId).find(
    (o) => o.order_number === orderNumber
  );
  if (!row) return null;
  return { ...row, items: [] };
}

function toOrderRow(order: {
  id: number;
  orderNumber: string;
  status: string;
  total: number;
  shippingTrackingCode: string | null;
  createdAt: Date;
}): MockOrderRow {
  return {
    id: order.id,
    order_number: order.orderNumber,
    status: order.status as OrderStatus,
    total: order.total,
    created_at: order.createdAt.toISOString().slice(0, 10),
    tracking_code: order.shippingTrackingCode ?? undefined,
  };
}

function resolveCheckoutAddress(body: CheckoutBody): string {
  const line = body.address?.trim();
  if (body.province?.trim() || body.city?.trim()) {
    return formatShippingAddress({
      province: body.province,
      city: body.city,
      address: line,
    });
  }
  return line ?? "";
}

/** پس از پرداخت موفق: pending → processing و کسر موجودی */
export async function activateOrderAfterPayment(
  orderNumber: string
): Promise<void> {
  if (!isDatabaseEnabled()) {
    for (const [, list] of memoryOrders) {
      const row = list.find((o) => o.order_number === orderNumber);
      if (row && row.status === "pending") {
        row.status = "processing";
      }
    }
    const detail = memoryOrderDetails.get(orderNumber);
    if (detail && detail.status === "pending") {
      detail.status = "processing";
    }
    return;
  }

  const activation = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { orderNumber },
      include: { items: true },
    });
    if (!order || order.status !== "pending") return null;

    for (const line of order.items) {
      const product = await tx.product.findUnique({
        where: { id: line.productId },
      });
      if (!product || product.stock < line.quantity) {
        throw new Error(
          product
            ? `موجودی ${product.nameFa} کافی نیست.`
            : `محصول سفارش یافت نشد.`
        );
      }
    }

    for (const line of order.items) {
      await tx.product.update({
        where: { id: line.productId },
        data: { stock: { decrement: line.quantity } },
      });

      const updated = await tx.product.findUnique({
        where: { id: line.productId },
        select: { stock: true, status: true },
      });
      if (updated && updated.stock <= 0 && updated.status === "active") {
        await tx.product.update({
          where: { id: line.productId },
          data: { status: "out_of_stock", isActive: false },
        });
      }
    }

    for (const line of order.items) {
      const product = await tx.product.findUnique({
        where: { id: line.productId },
        select: { nameFa: true, price: true },
      });
      if (!product) continue;

      const flashSale = await tx.flashSale.findFirst({
        where: {
          productName: product.nameFa,
          isActive: true,
          startsAt: { lte: order.createdAt },
          endsAt: { gte: order.createdAt },
        },
      });
      if (!flashSale) continue;

      const flashPrice = Math.round(
        product.price * (1 - flashSale.discountPercent / 100)
      );
      if (line.unitPrice === flashPrice) {
        await tx.flashSale.update({
          where: { id: flashSale.id },
          data: { soldQuantity: { increment: line.quantity } },
        });
      }
    }

    await tx.order.update({
      where: { id: order.id },
      data: { status: "processing" },
    });

    return { orderId: order.id, discountCodeId: order.discountCodeId };
  });

  if (activation) {
    if (activation.discountCodeId != null) {
      await incrementDiscountCodeUsage(activation.discountCodeId);
    }
    const { ensureSupplierShipmentsForOrder } = await import(
      "@/lib/server/order-supplier-shipment"
    );
    await ensureSupplierShipmentsForOrder(activation.orderId);
  }
}

/** بازگرداندن موجودی هنگام لغو سفارش پرداخت‌شده */
export async function restoreOrderStock(orderId: number): Promise<void> {
  if (!isDatabaseEnabled()) return;

  const items = await prisma.orderItem.findMany({ where: { orderId } });
  await prisma.$transaction(
    items.map((line) =>
      prisma.product.update({
        where: { id: line.productId },
        data: { stock: { increment: line.quantity } },
      })
    )
  );
}

export async function createOrderFromCheckout(
  userId: number,
  body: CheckoutBody
): Promise<{ orderNumber: string; total: number; id: number }> {
  const shippingMethod = body.shipping_method ?? "post";
  const shippingFee = SHIPPING_FEES[shippingMethod] ?? 45000;
  const fullAddress = resolveCheckoutAddress(body);
  const shippingProvince = body.province?.trim() || undefined;
  const shippingCity = body.city?.trim() || undefined;

  if (!isDatabaseEnabled()) {
    const orderNumber = generateOrderNumber();
    const items = body.items ?? [];
    const subtotal = items.reduce(
      (s, i) => s + (i.unit_price ?? 0) * i.quantity,
      0
    );

    let couponDiscount = 0;
    let discountCodeId: number | undefined;
    if (body.coupon_code?.trim()) {
      const couponLines = items.map((line) => ({
        product_id: line.product_id,
        quantity: line.quantity,
        unit_price: line.unit_price ?? 0,
        product_name: line.product_name,
        compare_at_unit_price: line.compare_at_unit_price,
        in_flash_sale: line.in_flash_sale,
      }));
      const validation = await validateCouponForCheckout(
        body.coupon_code,
        subtotal,
        couponLines
      );
      if (!validation.valid || !validation.coupon) {
        throw new Error(validation.error ?? "coupon_not_found");
      }
      couponDiscount = validation.discount;
      discountCodeId = validation.coupon.id;
    }

    const total = Math.max(0, subtotal - couponDiscount) + shippingFee;
    const row: MockOrderRow = {
      id: Date.now(),
      order_number: orderNumber,
      status: "pending",
      total,
      created_at: new Date().toISOString().slice(0, 10),
    };
    const list = memoryOrders.get(userId) ?? [];
    list.unshift(row);
    memoryOrders.set(userId, list);
    memoryOrderDetails.set(orderNumber, {
      ...row,
      items: items.map((i, idx) => ({
        id: idx + 1,
        product_id: i.product_id,
        name: `محصول #${i.product_id}`,
        quantity: i.quantity,
        unit_price: i.unit_price ?? 0,
      })),
      shipping_method: shippingMethod,
      shipping_fee: shippingFee,
      recipient_name: body.full_name,
      recipient_mobile: body.mobile,
      shipping_address: fullAddress || body.address,
      shipping_province: shippingProvince ?? null,
      shipping_city: shippingCity ?? null,
    });
    await syncCartItems(userId, []);
    return { orderNumber, total, id: row.id };
  }

  const orderNumber = generateOrderNumber();

  const result = await prisma.$transaction(async (tx) => {
    const cartRows = await tx.cartItem.findMany({
      where: { userId },
      include: { product: { include: { supplier: true } } },
    });

    const lineInputs: CheckoutItemInput[] =
      body.items?.length && body.items.length > 0
        ? body.items
        : cartRows.map((c) => ({
            product_id: c.productId,
            quantity: c.quantity,
            unit_price: c.product.price,
            product_name: c.product.nameFa,
          }));

    if (lineInputs.length === 0) {
      throw new Error("سبد خرید خالی است.");
    }

    let subtotal = 0;
    const lineData: {
      productId: number;
      supplierId: number;
      quantity: number;
      unitPrice: number;
    }[] = [];

    for (const line of lineInputs) {
      const product = await tx.product.findUnique({
        where: { id: line.product_id },
        include: { supplier: true },
      });
      if (!product || !product.isActive) {
        throw new Error(`محصول #${line.product_id} موجود نیست.`);
      }
      if (product.stock < line.quantity) {
        throw new Error(`موجودی ${product.nameFa} کافی نیست.`);
      }
      const unitPrice = line.unit_price ?? product.price;
      subtotal += unitPrice * line.quantity;
      lineData.push({
        productId: product.id,
        supplierId: product.supplierId,
        quantity: line.quantity,
        unitPrice,
      });
    }

    let couponDiscount = 0;
    let couponCode: string | undefined;
    let discountCodeId: number | undefined;
    if (body.coupon_code?.trim()) {
      const couponLines = lineInputs.map((line) => ({
        product_id: line.product_id,
        quantity: line.quantity,
        unit_price: line.unit_price ?? 0,
        product_name: line.product_name,
        compare_at_unit_price: line.compare_at_unit_price,
        in_flash_sale: line.in_flash_sale,
      }));
      const validation = await validateCouponForCheckout(
        body.coupon_code,
        subtotal,
        couponLines
      );
      if (!validation.valid || !validation.coupon) {
        throw new Error(validation.error ?? "coupon_not_found");
      }
      couponDiscount = validation.discount;
      couponCode = validation.coupon.code;
      discountCodeId = validation.coupon.id;
    }

    const total = Math.max(0, subtotal - couponDiscount) + shippingFee;

    const order = await tx.order.create({
      data: {
        userId,
        orderNumber,
        status: "pending",
        total,
        shippingMethod,
        shippingFee,
        couponCode,
        couponDiscount,
        discountCodeId,
        recipientName: body.full_name?.trim(),
        recipientMobile: body.mobile?.trim(),
        shippingProvince,
        shippingCity,
        shippingAddress: fullAddress || undefined,
        postalCode: body.postal_code?.trim(),
        items: {
          create: lineData,
        },
      },
    });

    await tx.cartItem.deleteMany({ where: { userId } });

    return order;
  });

  return {
    orderNumber: result.orderNumber,
    total: result.total,
    id: result.id,
  };
}

export async function listOrdersForUser(userId: number): Promise<MockOrderRow[]> {
  if (!isDatabaseEnabled()) {
    return demoOrdersForUser(userId);
  }

  try {
    const rows = await prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    if (rows.length > 0) {
      return rows.map(toOrderRow);
    }
  } catch {
    /* fallback to demo orders when DB is unavailable */
  }

  return demoOrdersForUser(userId);
}

export async function getOrderForUser(
  userId: number,
  orderNumber: string
): Promise<OrderDetailDto | null> {
  if (!isDatabaseEnabled()) {
    return demoOrderDetail(userId, orderNumber);
  }

  try {
    const order = await prisma.order.findFirst({
      where: { userId, orderNumber },
      include: {
        items: { include: { product: true } },
      },
    });

    if (order) {
      return {
        ...toOrderRow(order),
        items: order.items.map((i) => ({
          id: i.id,
          product_id: i.productId,
          name: i.product.nameFa,
          quantity: i.quantity,
          unit_price: i.unitPrice,
        })),
        shipping_method: order.shippingMethod,
        shipping_fee: order.shippingFee,
        recipient_name: order.recipientName,
        recipient_mobile: order.recipientMobile,
        shipping_address: order.shippingAddress,
        shipping_province: order.shippingProvince,
        shipping_city: order.shippingCity,
      };
    }
  } catch {
    /* fallback to demo order detail */
  }

  return demoOrderDetail(userId, orderNumber);
}

export async function confirmOrderDelivery(
  userId: number,
  orderNumber: string,
  confirmationCode: string
): Promise<{ ok: boolean; error?: "INVALID_CODE" | "NOT_ALLOWED" }> {
  const code = confirmationCode.trim();
  if (!code) return { ok: false, error: "INVALID_CODE" };

  if (!isDatabaseEnabled()) {
    const detail = memoryOrderDetails.get(orderNumber);
    const list = memoryOrders.get(userId);
    const row = list?.find((o) => o.order_number === orderNumber);
    if (!detail || !row || row.status !== "shipped") {
      return { ok: false, error: "NOT_ALLOWED" };
    }
    if (detail.delivery_confirmation_code !== code) {
      return { ok: false, error: "INVALID_CODE" };
    }
    detail.status = "delivered";
    row.status = "delivered";
    return { ok: true };
  }

  const order = await prisma.order.findFirst({
    where: { userId, orderNumber, status: "shipped" },
    select: { id: true, deliveryConfirmationCode: true },
  });

  if (!order) return { ok: false, error: "NOT_ALLOWED" };
  if (order.deliveryConfirmationCode !== code) {
    return { ok: false, error: "INVALID_CODE" };
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: "delivered", deliveredAt: new Date() },
  });

  return { ok: true };
}

/** برای ادمین: تنظیم کد تحویل در حالت mock */
export function setMemoryOrderDeliveryCode(
  orderNumber: string,
  code: string
): void {
  const detail = memoryOrderDetails.get(orderNumber);
  if (detail) detail.delivery_confirmation_code = code;
}

/** فیلدهای اضافی سفارش در حالت mock — فقط برای پنل ادمین */
export function getMemoryOrderAdminExtras(orderNumber: string): {
  shipping_province?: string | null;
  shipping_city?: string | null;
  delivery_confirmation_code?: string | null;
} {
  const detail = memoryOrderDetails.get(orderNumber);
  if (!detail) return {};
  return {
    shipping_province: detail.shipping_province,
    shipping_city: detail.shipping_city,
    delivery_confirmation_code: detail.delivery_confirmation_code,
  };
}
