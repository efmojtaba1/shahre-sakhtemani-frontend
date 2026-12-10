import type { MockSupplierApplication } from "@/data/mock-panel-data";

export function mapSupplierApplicationFromDb(row: {
  id: number;
  userId?: number | null;
  trackingCode?: string | null;
  fullName: string;
  nationalId: string;
  shopName: string;
  status: "pending" | "approved" | "rejected";
  createdAt: Date;
  mobile: string;
  email: string;
  province: string | null;
  city: string | null;
  shopAddress: string | null;
}): MockSupplierApplication {
  const province = row.province ?? undefined;
  const city = row.city ?? undefined;
  const street_address = row.shopAddress ?? undefined;
  return {
    id: row.id,
    user_id: row.userId ?? undefined,
    tracking_code: row.trackingCode ?? undefined,
    full_name: row.fullName,
    national_id: row.nationalId,
    shop_name: row.shopName,
    status: row.status,
    created_at: row.createdAt.toISOString().slice(0, 10),
    mobile: row.mobile,
    email: row.email,
    province,
    city,
    street_address,
    address: street_address,
  };
}

export function isSupplierAccountActive(
  app: Pick<MockSupplierApplication, "status" | "account_active">
): boolean {
  if (app.status !== "approved") return false;
  return app.account_active !== false;
}

/** وضعیت نمایشی بج — تأییدشده با حساب غیرفعال → inactive */
export function supplierApplicationDisplayStatus(
  app: Pick<MockSupplierApplication, "status" | "account_active">
): MockSupplierApplication["status"] | "inactive" {
  if (app.status === "approved" && !isSupplierAccountActive(app)) {
    return "inactive";
  }
  return app.status;
}
