import { generateDeliveryConfirmationCode } from "@/lib/order-lifecycle";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { mem } from "@/lib/server/memory-data";
import { setMemoryOrderDeliveryCode } from "@/lib/server/orders";

export type SupplierShipmentRow = {
  orderId: number;
  supplierId: number;
  trackingCode: string | null;
  status: "pending" | "shipped";
};

const memorySupplierShipments = new Map<string, SupplierShipmentRow>();

function shipmentKey(orderId: number, supplierId: number): string {
  return `${orderId}:${supplierId}`;
}

/** پس از پرداخت: یک ردیف ارسال per تأمین‌کننده */
export async function ensureSupplierShipmentsForOrder(
  orderId: number
): Promise<void> {
  if (!isDatabaseEnabled()) {
    const supplierOrder = mem.supplierOrders.find((o) => o.id === orderId);
    const supplierId = 3;
    const key = shipmentKey(orderId, supplierId);
    if (!memorySupplierShipments.has(key)) {
      memorySupplierShipments.set(key, {
        orderId,
        supplierId,
        trackingCode: null,
        status: "pending",
      });
    }
    return;
  }

  const supplierIds = await prisma.orderItem.findMany({
    where: { orderId },
    select: { supplierId: true },
    distinct: ["supplierId"],
  });

  if (supplierIds.length === 0) return;

  for (const row of supplierIds) {
    await prisma.orderSupplierShipment.upsert({
      where: {
        orderId_supplierId: { orderId, supplierId: row.supplierId },
      },
      update: {},
      create: {
        orderId,
        supplierId: row.supplierId,
        status: "pending",
      },
    });
  }
}

async function allSuppliersShipped(orderId: number): Promise<boolean> {
  if (!isDatabaseEnabled()) {
    const rows = [...memorySupplierShipments.values()].filter(
      (r) => r.orderId === orderId
    );
    return rows.length > 0 && rows.every((r) => r.status === "shipped");
  }

  const rows = await prisma.orderSupplierShipment.findMany({
    where: { orderId },
    select: { status: true },
  });
  return rows.length > 0 && rows.every((r) => r.status === "shipped");
}

/** وقتی همه تأمین‌کننده‌ها ارسال کردند → سفارش shipped + کد تحویل */
export async function promoteOrderToShippedIfComplete(
  orderId: number
): Promise<void> {
  const complete = await allSuppliersShipped(orderId);
  if (!complete) return;

  if (!isDatabaseEnabled()) {
    const order = mem.adminOrders.find((o) => o.id === orderId);
    const supplierOrder = mem.supplierOrders.find((o) => o.id === orderId);
    const orderNumber = order?.order_number ?? supplierOrder?.order_number;
    if (!orderNumber) return;
    if (order && order.status === "processing") {
      order.status = "shipped";
    }
    if (supplierOrder && supplierOrder.status === "processing") {
      supplierOrder.status = "shipped";
    }
    setMemoryOrderDeliveryCode(orderNumber, generateDeliveryConfirmationCode());
    return;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true, deliveryConfirmationCode: true },
  });
  if (!order || order.status !== "processing") return;

  const firstTracking = await prisma.orderSupplierShipment.findFirst({
    where: { orderId, status: "shipped" },
    select: { trackingCode: true },
    orderBy: { shippedAt: "asc" },
  });

  await prisma.order.update({
    where: { id: orderId },
    data: {
      status: "shipped",
      shippingTrackingCode: firstTracking?.trackingCode ?? undefined,
      deliveryConfirmationCode:
        order.deliveryConfirmationCode ?? generateDeliveryConfirmationCode(),
    },
  });
}

export async function markSupplierShipmentShipped(
  supplierId: number,
  orderId: number,
  trackingCode: string
): Promise<void> {
  const tracking = trackingCode.trim();
  if (!tracking) throw new Error("TRACKING_CODE_REQUIRED");

  if (!isDatabaseEnabled()) {
    const key = shipmentKey(orderId, supplierId);
    let row = memorySupplierShipments.get(key);
    if (!row) {
      row = {
        orderId,
        supplierId,
        trackingCode: null,
        status: "pending",
      };
      memorySupplierShipments.set(key, row);
    }
    if (row.status === "shipped") throw new Error("ALREADY_SHIPPED");

    const supplierOrder = mem.supplierOrders.find((o) => o.id === orderId);
    if (!supplierOrder || supplierOrder.status !== "processing") {
      throw new Error("ORDER_NOT_SHIPPABLE");
    }

    row.status = "shipped";
    row.trackingCode = tracking;
    supplierOrder.status = "shipped";
    supplierOrder.tracking_code = tracking;

    const shipment = mem.shipments.find(
      (s) => s.order_number === supplierOrder.order_number
    );
    const adminOrder = mem.adminOrders.find((o) => o.id === orderId);
    if (shipment) {
      shipment.tracking = tracking;
      shipment.status = "shipped";
    } else if (adminOrder) {
      mem.shipments.unshift({
        id: Date.now(),
        order_number: supplierOrder.order_number,
        supplier_id: supplierId,
        tracking,
        status: "shipped",
        supplier: "رستری گلدن کافی",
        customer: adminOrder.customer,
        province: "تهران",
        city: "تهران",
      });
    }

    await promoteOrderToShippedIfComplete(orderId);
    return;
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true },
  });
  if (!order || order.status !== "processing") {
    throw new Error("ORDER_NOT_SHIPPABLE");
  }

  const hasItems = await prisma.orderItem.findFirst({
    where: { orderId, supplierId },
  });
  if (!hasItems) throw new Error("ORDER_NOT_FOUND");

  await ensureSupplierShipmentsForOrder(orderId);

  const shipment = await prisma.orderSupplierShipment.findUnique({
    where: { orderId_supplierId: { orderId, supplierId } },
  });
  if (!shipment) throw new Error("ORDER_NOT_FOUND");
  if (shipment.status === "shipped") throw new Error("ALREADY_SHIPPED");

  await prisma.orderSupplierShipment.update({
    where: { id: shipment.id },
    data: {
      status: "shipped",
      trackingCode: tracking,
      shippedAt: new Date(),
    },
  });

  await promoteOrderToShippedIfComplete(orderId);
}

/** ادمین: ثبت ارسال برای همه تأمین‌کننده‌های در انتظار با یک کد رهگیری */
export async function markAllSupplierShipmentsShipped(
  orderId: number,
  trackingCode: string
): Promise<void> {
  const tracking = trackingCode.trim();
  if (!tracking) throw new Error("TRACKING_CODE_REQUIRED");

  if (!isDatabaseEnabled()) {
    for (const row of memorySupplierShipments.values()) {
      if (row.orderId === orderId && row.status === "pending") {
        row.status = "shipped";
        row.trackingCode = tracking;
      }
    }
    return;
  }

  await ensureSupplierShipmentsForOrder(orderId);

  await prisma.orderSupplierShipment.updateMany({
    where: { orderId, status: "pending" },
    data: {
      status: "shipped",
      trackingCode: tracking,
      shippedAt: new Date(),
    },
  });
}

export async function getSupplierShipmentForOrder(
  orderId: number,
  supplierId: number
): Promise<SupplierShipmentRow | null> {
  if (!isDatabaseEnabled()) {
    return memorySupplierShipments.get(shipmentKey(orderId, supplierId)) ?? null;
  }

  const row = await prisma.orderSupplierShipment.findUnique({
    where: { orderId_supplierId: { orderId, supplierId } },
    select: {
      orderId: true,
      supplierId: true,
      trackingCode: true,
      status: true,
    },
  });
  if (!row) return null;
  return {
    orderId: row.orderId,
    supplierId: row.supplierId,
    trackingCode: row.trackingCode,
    status: row.status,
  };
}
