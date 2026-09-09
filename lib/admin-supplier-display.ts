import {
  MOCK_SUPPLIER_APPLICATIONS,
  type MockSupplierApplication,
} from "@/data/mock-panel-data";

const DEFAULT_SUPPLIER_DOCUMENTS: MockSupplierApplication["documents"] = [
  { label: "کارت ملی", url: "/images/products/p1.png" },
  { label: "مجوز کسب‌وکار", url: "/images/products/p2.png" },
];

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

/** تکمیل مدارک و فیلدهای نمونه برای نمایش در پنل ادمین */
export function enrichSupplierApplication(
  app: MockSupplierApplication
): MockSupplierApplication {
  const sample = MOCK_SUPPLIER_APPLICATIONS.find((s) => s.id === app.id);
  if (sample) {
    return {
      ...sample,
      ...app,
      status: app.status,
      account_active:
        app.account_active ??
        sample.account_active ??
        (app.status === "approved"),
      cooperation_role:
        app.cooperation_role ?? sample.cooperation_role,
      documents: sample.documents ?? app.documents ?? DEFAULT_SUPPLIER_DOCUMENTS,
    };
  }
  return {
    ...app,
    account_active:
      app.account_active ?? (app.status === "approved" ? true : undefined),
    cooperation_role: app.cooperation_role ?? "تأمین‌کننده",
    documents:
      app.documents && app.documents.length > 0
        ? app.documents
        : DEFAULT_SUPPLIER_DOCUMENTS,
  };
}

/** ادغام ردیف‌های DB با نمونه‌های mock که هنوز در دیتابیس نیستند */
export function mergeSupplierApplicationsWithMockSamples(
  fromDb: MockSupplierApplication[]
): MockSupplierApplication[] {
  const dbIds = new Set(fromDb.map((a) => a.id));
  const extras = MOCK_SUPPLIER_APPLICATIONS.filter((m) => !dbIds.has(m.id));
  return [...fromDb, ...extras];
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
