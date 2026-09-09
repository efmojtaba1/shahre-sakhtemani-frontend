import { parseShippingAddress } from "@/lib/iran-locations/format";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { initDefaultRoles } from "@/lib/server/admin-roles";
import { initAdminLocationStore } from "@/lib/server/admin-locations-store";
import { mem } from "@/lib/server/memory-data";
import {
  MOCK_AUDIT_LOGS,
  MOCK_LOCATIONS,
  MOCK_PERMISSIONS,
  MOCK_ROLES,
  MOCK_SHIPMENTS,
  type MockAuditLog,
  type MockLocation,
  type MockPermission,
  type MockRole,
  type MockShipment,
} from "@/data/mock-panel-data";

export async function listAdminPermissions(): Promise<MockPermission[]> {
  const { listAdminPermissionsDetailed, initDefaultRoles } = await import(
    "@/lib/server/admin-roles"
  );
  initDefaultRoles();
  return listAdminPermissionsDetailed();
}

export async function createAdminPermissionRecord(input: {
  label: string;
  name: string;
  guard?: string;
}): Promise<MockPermission> {
  const { createAdminPermission, initDefaultRoles } = await import(
    "@/lib/server/admin-roles"
  );
  initDefaultRoles();
  return createAdminPermission(input);
}

export async function listAdminRoles(): Promise<MockRole[]> {
  const { listAdminRolesDetailed, initDefaultRoles } = await import(
    "@/lib/server/admin-roles"
  );
  initDefaultRoles();
  return listAdminRolesDetailed();
}

export async function listAdminLocations(): Promise<MockLocation[]> {
  const { listAdminProvinces } = await import(
    "@/lib/server/admin-locations-store"
  );
  const provinces = await listAdminProvinces();
  return provinces.map((p) => ({
    id: p.id,
    name: p.name,
    type: "province" as const,
    parent: "ایران",
  }));
}

export async function listAdminAuditLogs(): Promise<MockAuditLog[]> {
  return mem.auditLogs;
}

function resolveDestinationLocation(order: {
  shippingProvince: string | null;
  shippingCity: string | null;
  shippingAddress: string | null;
}): { province: string; city: string } {
  const province =
    order.shippingProvince?.trim() ||
    parseShippingAddress(order.shippingAddress).province;
  const city =
    order.shippingCity?.trim() ||
    parseShippingAddress(order.shippingAddress).city;
  return {
    province: province || "—",
    city: city || "—",
  };
}

export async function listAdminShipments(): Promise<MockShipment[]> {
  if (!isDatabaseEnabled()) return mem.shipments;

  const rows = await prisma.orderSupplierShipment.findMany({
    where: {
      status: "shipped",
      order: { status: { in: ["processing", "shipped", "delivered"] } },
    },
    include: {
      order: { include: { user: true } },
      supplier: true,
    },
    orderBy: { shippedAt: "desc" },
    take: 100,
  });

  return rows.map((r) => {
    const { province, city } = resolveDestinationLocation(r.order);
    const customer =
      r.order.recipientName?.trim() || r.order.user.name;
    return {
      id: r.orderId * 10_000 + r.supplierId,
      order_number: r.order.orderNumber,
      supplier_id: r.supplierId,
      tracking: r.trackingCode ?? "—",
      status: r.order.status === "delivered" ? "delivered" : "shipped",
      supplier: r.supplier.shopName,
      customer,
      province,
      city,
    };
  });
}

export async function syncAdminPermissions(actorEmail: string): Promise<{
  synced: number;
  message: string;
}> {
  mem.permissions = JSON.parse(JSON.stringify(MOCK_PERMISSIONS));

  const entry: MockAuditLog = {
    id: Date.now(),
    action: "permissions.sync",
    user: actorEmail,
    entity: "Role permissions",
    created_at: new Date().toISOString(),
  };
  mem.auditLogs.unshift(entry);

  return {
    synced: mem.permissions.length,
    message: "ok",
  };
}

/** مقداردهی اولیه حافظه برای ماژول‌های سیستمی */
export function initAdminSystemMemory() {
  // فقط اگر هیچ دسترسی وجود نداشت، MOCK را کپی کن
  // (دسترسی‌های جدید کاربر حفظ می‌شوند)
  if (mem.permissions.length === 0) {
    mem.permissions = JSON.parse(JSON.stringify(MOCK_PERMISSIONS));
  } else {
    // اطمینان از اینکه MOCK_PERMISSIONS همیشه موجود است
    for (const mock of MOCK_PERMISSIONS) {
      if (!mem.permissions.some((p) => p.id === mock.id)) {
        mem.permissions.push({ ...mock });
      }
    }
  }
  if (mem.roles.length === 0) {
    initDefaultRoles();
  }
  if (mem.locations.length === 0) {
    mem.locations = JSON.parse(JSON.stringify(MOCK_LOCATIONS));
  }
  if (mem.auditLogs.length === 0) {
    mem.auditLogs = JSON.parse(JSON.stringify(MOCK_AUDIT_LOGS));
  }
  if (mem.shipments.length === 0) {
    mem.shipments = JSON.parse(JSON.stringify(MOCK_SHIPMENTS));
  }
  void initAdminLocationStore();
}

initAdminSystemMemory();
