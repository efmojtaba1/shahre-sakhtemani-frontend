import type { SupplierApplicationFormData } from "@/types/supplier-application-form";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { mem } from "@/lib/server/memory-data";
import type { MockSupplierApplication } from "@/data/mock-panel-data";
import { mapSupplierApplicationFromDb } from "@/lib/admin-supplier-display";

export interface UserSupplierApplicationRow {
  id: number;
  tracking_code: string;
  shop_name: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

function buildTrackingCode(id: number, createdAt = new Date()): string {
  const year = createdAt.getFullYear();
  return `SA-${year}-${String(id).padStart(5, "0")}`;
}

function resolveTrackingCode(
  app: Pick<MockSupplierApplication, "id" | "created_at" | "tracking_code">
): string {
  if (app.tracking_code?.trim()) return app.tracking_code.trim();
  const createdAt = app.created_at ? new Date(app.created_at) : new Date();
  return buildTrackingCode(app.id, createdAt);
}

function toUserRow(app: MockSupplierApplication): UserSupplierApplicationRow {
  return {
    id: app.id,
    tracking_code: resolveTrackingCode(app),
    shop_name: app.shop_name,
    status: app.status,
    created_at: app.created_at,
  };
}

export async function listUserSupplierApplications(
  userId: number
): Promise<UserSupplierApplicationRow[]> {
  if (!isDatabaseEnabled()) {
    return mem.supplierApplications
      .filter((a) => a.user_id === userId)
      .map(toUserRow)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  const rows = await prisma.supplierApplication.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return rows.map((row) => {
    const mapped = mapSupplierApplicationFromDb(row);
    return toUserRow({
      ...mapped,
      tracking_code: row.trackingCode ?? undefined,
    });
  });
}

export async function createUserSupplierApplication(
  userId: number,
  input: SupplierApplicationFormData
): Promise<UserSupplierApplicationRow> {
  const full_name = input.full_name.trim();
  const national_id = input.national_id.trim();
  const mobile = input.mobile.trim();
  const email = input.email.trim();
  const shop_name = input.shop_name.trim();
  const province = input.province.trim();
  const city = input.city.trim();
  const shopAddress = input.address?.trim() || null;

  if (
    !full_name ||
    !national_id ||
    !mobile ||
    !email ||
    !shop_name ||
    !province ||
    !city
  ) {
    throw new Error("validation");
  }

  if (!isDatabaseEnabled()) {
    const id = Date.now();
    const created_at = new Date().toISOString().slice(0, 10);
    const tracking_code = buildTrackingCode(id);
    const app: MockSupplierApplication = {
      id,
      user_id: userId,
      tracking_code,
      full_name,
      national_id,
      shop_name,
      status: "pending",
      created_at,
      mobile,
      email,
      province,
      city,
      street_address: shopAddress ?? undefined,
      address: shopAddress ?? undefined,
      cooperation_role: input.business_type?.trim() || "تأمین‌کننده",
    };
    mem.supplierApplications.unshift(app);
    return toUserRow(app);
  }

  const row = await prisma.supplierApplication.create({
    data: {
      userId,
      fullName: full_name,
      nationalId: national_id,
      mobile,
      email,
      shopName: shop_name,
      province,
      city,
      shopAddress,
      status: "pending",
    },
  });

  const trackingCode = buildTrackingCode(row.id, row.createdAt);
  const updated = await prisma.supplierApplication.update({
    where: { id: row.id },
    data: { trackingCode },
  });

  const mapped = mapSupplierApplicationFromDb(updated);
  return toUserRow({
    ...mapped,
    tracking_code: trackingCode,
  });
}
