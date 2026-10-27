import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { mem } from "@/lib/server/memory-data";
import {
  SUPPLIER_DASHBOARD_STATS,
  SUPPLIER_SALES_CHART,
  type MockOrderRow,
  type MockSettlement,
  type MockSupplierProduct,
  type SupplierSettings,
} from "@/data/mock-panel-data";

async function supplierIdForUser(userId: number): Promise<number | null> {
  const s = await prisma.supplier.findUnique({ where: { userId } });
  return s?.id ?? null;
}

export async function getSupplierSettings(
  userId: number
): Promise<SupplierSettings> {
  if (!isDatabaseEnabled()) return mem.supplierSettings;

  const s = await prisma.supplier.findUnique({ where: { userId } });
  if (!s) return mem.supplierSettings;

  return {
    shop_name: s.shopName,
    is_on_vacation: s.isOnVacation,
    delivery_radius_km: s.deliveryRadiusKm ?? 15,
    latitude: s.latitude,
    longitude: s.longitude,
  };
}

export async function updateSupplierSettings(
  userId: number,
  data: Partial<SupplierSettings>
): Promise<SupplierSettings> {
  if (!isDatabaseEnabled()) {
    Object.assign(mem.supplierSettings, data);
    return mem.supplierSettings;
  }

  const s = await prisma.supplier.update({
    where: { userId },
    data: {
      ...(data.shop_name !== undefined ? { shopName: data.shop_name } : {}),
      ...(data.is_on_vacation !== undefined
        ? { isOnVacation: data.is_on_vacation }
        : {}),
      ...(data.delivery_radius_km !== undefined
        ? { deliveryRadiusKm: data.delivery_radius_km }
        : {}),
      ...(data.latitude !== undefined ? { latitude: data.latitude } : {}),
      ...(data.longitude !== undefined ? { longitude: data.longitude } : {}),
    },
  });

  return {
    shop_name: s.shopName,
    is_on_vacation: s.isOnVacation,
    delivery_radius_km: s.deliveryRadiusKm ?? 15,
    latitude: s.latitude,
    longitude: s.longitude,
  };
}

export async function listSupplierProducts(
  userId: number
): Promise<MockSupplierProduct[]> {
  if (!isDatabaseEnabled()) return mem.supplierProducts;

  const sid = await supplierIdForUser(userId);
  if (!sid) return [];

  const rows = await prisma.product.findMany({
    where: { supplierId: sid },
    orderBy: { id: "desc" },
  });

  return rows.map((p) => ({
    id: p.id,
    name: p.nameFa,
    sku: p.sku,
    price: p.price,
    stock: p.stock,
    status: p.isActive ? "active" : "pending",
  }));
}

export async function listSupplierOrders(
  userId: number
): Promise<MockOrderRow[]> {
  if (!isDatabaseEnabled()) {
    return mem.supplierOrders;
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) return [];

  const items = await prisma.orderItem.findMany({
    where: { supplierId: sid },
    include: { order: true },
    orderBy: { id: "desc" },
  });

  const { getSupplierShipmentForOrder } = await import(
    "@/lib/server/order-supplier-shipment"
  );

  const seen = new Set<number>();
  const orders: MockOrderRow[] = [];

  for (const item of items) {
    if (seen.has(item.orderId)) continue;
    seen.add(item.orderId);
    const o = item.order;
    if (!["processing", "shipped", "delivered"].includes(o.status)) continue;

    const supplierShipment = await getSupplierShipmentForOrder(o.id, sid);
    const supplierShipped = supplierShipment?.status === "shipped";

    orders.push({
      id: o.id,
      order_number: o.orderNumber,
      status: supplierShipped ? "shipped" : "processing",
      total: o.total,
      created_at: o.createdAt.toISOString().slice(0, 10),
      tracking_code: supplierShipment?.trackingCode ?? undefined,
    });
  }

  return orders;
}

export async function markSupplierOrderShipped(
  userId: number,
  orderId: number,
  trackingCode: string
): Promise<void> {
  const sid = await supplierIdForUser(userId);
  if (!sid) throw new Error("ORDER_NOT_FOUND");

  const { markSupplierShipmentShipped } = await import(
    "@/lib/server/order-supplier-shipment"
  );
  await markSupplierShipmentShipped(sid, orderId, trackingCode);
}

export async function listSupplierSettlements(
  userId: number
): Promise<MockSettlement[]> {
  if (!isDatabaseEnabled()) return mem.supplierSettlements;

  const sid = await supplierIdForUser(userId);
  if (!sid) return [];

  const rows = await prisma.settlement.findMany({
    where: { supplierId: sid },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((s) => ({
    id: s.id,
    amount: s.amount,
    status: s.status as MockSettlement["status"],
    created_at: s.createdAt.toISOString().slice(0, 10),
    iban: s.iban,
  }));
}

export async function requestSettlement(
  userId: number,
  body: { amount: number; iban: string }
): Promise<MockSettlement> {
  if (!isDatabaseEnabled()) {
    const item: MockSettlement = {
      id: Date.now(),
      amount: body.amount,
      status: "pending",
      created_at: new Date().toISOString().slice(0, 10),
      iban: body.iban,
    };
    mem.supplierSettlements.unshift(item);
    return item;
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) throw new Error("پروفایل تأمین‌کننده یافت نشد.");

  const row = await prisma.settlement.create({
    data: {
      supplierId: sid,
      amount: body.amount,
      iban: body.iban,
      status: "pending",
    },
  });

  return {
    id: row.id,
    amount: row.amount,
    status: row.status as MockSettlement["status"],
    created_at: row.createdAt.toISOString().slice(0, 10),
    iban: row.iban,
  };
}

async function supplierSalesTotals(supplierId: number) {
  const items = await prisma.orderItem.findMany({
    where: { supplierId },
    include: { order: true, product: true },
  });

  let totalSales = 0;
  const orderIds = new Set<number>();
  const byMonth = new Map<string, number>();
  const byProduct = new Map<string, { sales: number; revenue: number }>();

  for (const item of items) {
    // لایهٔ legacy prisma هنوز مقدار قدیمی double-L را ذخیره می‌کند
    if (item.order.status === "cancelled") continue;
    const lineTotal = item.unitPrice * item.quantity;
    totalSales += lineTotal;
    orderIds.add(item.orderId);

    const d = item.order.createdAt;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, (byMonth.get(key) ?? 0) + lineTotal);

    const name = item.product?.nameFa ?? `#${item.productId}`;
    const prev = byProduct.get(name) ?? { sales: 0, revenue: 0 };
    byProduct.set(name, {
      sales: prev.sales + item.quantity,
      revenue: prev.revenue + lineTotal,
    });
  }

  const chart = [...byMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, amount]) => ({ month, amount }));

  const topProducts = [...byProduct.entries()]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5)
    .map(([name, v]) => ({ name, sales: v.sales, revenue: v.revenue }));

  return { totalSales, ordersCount: orderIds.size, chart, topProducts };
}

export async function getSupplierDashboard(userId: number) {
  if (!isDatabaseEnabled()) {
    return { stats: SUPPLIER_DASHBOARD_STATS, chart: SUPPLIER_SALES_CHART };
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) {
    return {
      stats: {
        total_sales: 0,
        orders_count: 0,
        growth_percent: 0,
        pending_settlements: 0,
      },
      chart: [],
    };
  }

  const { totalSales, ordersCount, chart } = await supplierSalesTotals(sid);

  const pendingSettlements = await prisma.settlement.aggregate({
    where: { supplierId: sid, status: "pending" },
    _sum: { amount: true },
  });

  const monthAgo = new Date();
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  const recentItems = await prisma.orderItem.count({
    where: { supplierId: sid, order: { createdAt: { gte: monthAgo } } },
  });
  const growthPercent =
    ordersCount > 0
      ? Math.min(99, Math.round((recentItems / ordersCount) * 100))
      : 12.5;

  return {
    stats: {
      total_sales: totalSales,
      orders_count: ordersCount,
      growth_percent: growthPercent,
      pending_settlements: pendingSettlements._sum.amount ?? 0,
    },
    chart: chart.length > 0 ? chart : SUPPLIER_SALES_CHART,
  };
}

export async function getSupplierAnalytics(userId: number) {
  if (!isDatabaseEnabled()) {
    return {
      stats: {
        conversion_percent: 3.2,
        avg_basket: 294_000,
        product_views: 1240,
        growth_percent: SUPPLIER_DASHBOARD_STATS.growth_percent,
      },
      chart: SUPPLIER_SALES_CHART,
      top_products: [
        { name: "اسپرسو بن مانو", sales: 48, revenue: 8_400_000 },
        { name: "قهوه ترک مقدم", sales: 32, revenue: 4_928_000 },
        { name: "دمی یمن", sales: 18, revenue: 5_202_000 },
      ],
    };
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) {
    return {
      stats: {
        conversion_percent: 0,
        avg_basket: 0,
        product_views: 0,
        growth_percent: 0,
      },
      chart: [],
      top_products: [],
    };
  }

  const { totalSales, ordersCount, chart, topProducts } =
    await supplierSalesTotals(sid);

  const productCount = await prisma.product.count({ where: { supplierId: sid } });
  const monthAgo = new Date();
  monthAgo.setMonth(monthAgo.getMonth() - 1);
  const recentItems = await prisma.orderItem.count({
    where: { supplierId: sid, order: { createdAt: { gte: monthAgo } } },
  });
  const growthPercent =
    ordersCount > 0
      ? Math.min(99, Math.round((recentItems / ordersCount) * 100))
      : 12.5;

  return {
    stats: {
      conversion_percent:
        productCount > 0
          ? Math.round((ordersCount / (productCount * 10)) * 1000) / 10
          : 0,
      avg_basket: ordersCount > 0 ? Math.round(totalSales / ordersCount) : 0,
      product_views: productCount * 120,
      growth_percent: growthPercent,
    },
    chart: chart.length > 0 ? chart : SUPPLIER_SALES_CHART,
    top_products: topProducts,
  };
}

export async function getSupplierSalesCsvRows(
  userId: number
): Promise<{ month: string; amount: number }[]> {
  if (!isDatabaseEnabled()) return SUPPLIER_SALES_CHART;

  const sid = await supplierIdForUser(userId);
  if (!sid) return [];

  const { chart } = await supplierSalesTotals(sid);
  return chart;
}

function toSupplierProduct(p: {
  id: number;
  nameFa: string;
  sku: string;
  price: number;
  stock: number;
  isActive: boolean;
}): MockSupplierProduct {
  return {
    id: p.id,
    name: p.nameFa,
    sku: p.sku,
    price: p.price,
    stock: p.stock,
    status: p.isActive ? "active" : "pending",
  };
}

export async function getSupplierProductForUser(
  userId: number,
  productId: number
): Promise<MockSupplierProduct | null> {
  if (!isDatabaseEnabled()) {
    return mem.supplierProducts.find((p) => p.id === productId) ?? null;
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) return null;

  const row = await prisma.product.findFirst({
    where: { id: productId, supplierId: sid },
  });
  return row ? toSupplierProduct(row) : null;
}

export async function updateSupplierProductForUser(
  userId: number,
  productId: number,
  body: Partial<Pick<MockSupplierProduct, "name" | "sku" | "price" | "stock">>
): Promise<MockSupplierProduct | null> {
  if (!isDatabaseEnabled()) {
    const idx = mem.supplierProducts.findIndex((p) => p.id === productId);
    if (idx < 0) return null;
    Object.assign(mem.supplierProducts[idx], body);
    return mem.supplierProducts[idx];
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) return null;

  const existing = await prisma.product.findFirst({
    where: { id: productId, supplierId: sid },
  });
  if (!existing) return null;

  const row = await prisma.product.update({
    where: { id: productId },
    data: {
      ...(body.name !== undefined ? { nameFa: body.name } : {}),
      ...(body.sku !== undefined ? { sku: body.sku } : {}),
      ...(body.price !== undefined ? { price: body.price } : {}),
      ...(body.stock !== undefined ? { stock: body.stock } : {}),
    },
  });

  return toSupplierProduct(row);
}

export async function deleteSupplierProductForUser(
  userId: number,
  productId: number
): Promise<boolean> {
  if (!isDatabaseEnabled()) {
    const idx = mem.supplierProducts.findIndex((p) => p.id === productId);
    if (idx < 0) return false;
    mem.supplierProducts.splice(idx, 1);
    return true;
  }

  const sid = await supplierIdForUser(userId);
  if (!sid) return false;

  const existing = await prisma.product.findFirst({
    where: { id: productId, supplierId: sid },
  });
  if (!existing) return false;

  await prisma.product.delete({ where: { id: productId } });
  return true;
}
