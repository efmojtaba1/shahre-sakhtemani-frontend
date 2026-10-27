import { Prisma, type OrderStatus as PrismaOrderStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { withDbTimeout } from "@/lib/server/db-timeout";
import { mem } from "@/lib/server/memory-data";
import { MOCK_CATEGORY_TREE } from "@/data/mock-categories";
import type { Category } from "@/types/models";
import type { AdminDashboardData } from "@/types/api";
import { autoSlugFromName } from "@/lib/server/catalog-slug";
import type {
  MockAdminOrder,
  MockAdminUser,
  MockAttribute,
  MockBanner,
  MockBlogPost,
  MockBrand,
  MockFlashSale,
  MockReview,
  MockSupplierApplication,
  MockTag,
  MockWithdrawal,
} from "@/data/mock-panel-data";
import type { OrderStatus } from "@/types/models";
import { isAdminAllowedOrderStatusTransition } from "@/lib/admin-order-status";
import { generateDeliveryConfirmationCode } from "@/lib/order-lifecycle";
import {
  getMemoryOrderAdminExtras,
  restoreOrderStock,
  setMemoryOrderDeliveryCode,
} from "@/lib/server/orders";
import { markAllSupplierShipmentsShipped } from "@/lib/server/order-supplier-shipment";
import {
  enrichAdminUserShopName,
} from "@/lib/admin-user-display";
import {
  enrichSupplierApplication,
  mapSupplierApplicationFromDb,
  mergeSupplierApplicationsWithMockSamples,
} from "@/lib/admin-supplier-display";
import { getSiteSettings } from "@/lib/server/site-settings";
import {
  accountStatusFromFlags,
  accountStatusToFlags,
  normalizeAdminUser,
  sortAdminUsersSystemAdminFirst,
  type AdminUserAccountStatus,
} from "@/lib/admin-user-status";

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  if (!isDatabaseEnabled()) return mem.adminDashboard;

  try {
    return await withDbTimeout(
      (async () => {
        const [users, productsTotal, ordersToday, withdrawalsPending] =
          await Promise.all([
            prisma.user.count(),
            prisma.product.count(),
            prisma.order.count({
              where: {
                createdAt: {
                  gte: new Date(new Date().setHours(0, 0, 0, 0)),
                },
              },
            }),
            prisma.withdrawal.count({ where: { status: "pending" } }),
          ]);

        return {
          users,
          products_total: productsTotal,
          orders_today: ordersToday,
          withdrawals_pending: withdrawalsPending,
        };
      })()
    );
  } catch {
    return mem.adminDashboard;
  }
}

export async function listAdminOrders(): Promise<MockAdminOrder[]> {
  if (!isDatabaseEnabled()) return mem.adminOrders;

  const rows = await prisma.order.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return rows.map((o) => ({
    id: o.id,
    order_number: o.orderNumber,
    customer: o.user.name,
    total: o.total,
    status: o.status,
    created_at: o.createdAt.toISOString().slice(0, 10),
  }));
}

export async function updateAdminOrderStatus(
  orderId: number,
  status: OrderStatus,
  trackingCode?: string
): Promise<void> {
  if (!isDatabaseEnabled()) {
    const o = mem.adminOrders.find((x) => x.id === orderId);
    if (!o) throw new Error("ORDER_NOT_FOUND");
    if (
      !isAdminAllowedOrderStatusTransition(o.status as OrderStatus, status)
    ) {
      throw new Error("INVALID_ORDER_STATUS_TRANSITION");
    }
    o.status = status;

    if (status === "shipped" && trackingCode) {
      const deliveryCode = generateDeliveryConfirmationCode();
      setMemoryOrderDeliveryCode(o.order_number, deliveryCode);

      const extras = getMemoryOrderAdminExtras(o.order_number);
      const province = extras.shipping_province?.trim() || "تهران";
      const city = extras.shipping_city?.trim() || "تهران";

      const shipment = mem.shipments.find(
        (s) => s.order_number === o.order_number
      );
      if (shipment) {
        shipment.tracking = trackingCode;
        shipment.status = status;
        shipment.province = province;
        shipment.city = city;
      } else {
        mem.shipments.unshift({
          id: Date.now(),
          order_number: o.order_number,
          supplier_id: 3,
          tracking: trackingCode,
          status,
          supplier: "رستری گلدن کافی",
          customer: o.customer,
          province,
          city,
        });
      }
    }

    if (status === "canceled") {
      const shipment = mem.shipments.find(
        (s) => s.order_number === o.order_number
      );
      if (shipment) shipment.status = status;
    }
    return;
  }

  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: { status: true },
  });
  if (!existing) throw new Error("ORDER_NOT_FOUND");
  if (
    !isAdminAllowedOrderStatusTransition(
      existing.status as OrderStatus,
      status
    )
  ) {
    throw new Error("INVALID_ORDER_STATUS_TRANSITION");
  }

  if (status === "canceled" && existing.status === "processing") {
    await restoreOrderStock(orderId);
  }

  if (status === "shipped" && trackingCode) {
    await markAllSupplierShipmentsShipped(orderId, trackingCode);
  }

  const deliveryCode =
    status === "shipped" ? generateDeliveryConfirmationCode() : undefined;

  await prisma.order.update({
    where: { id: orderId },
    data: {
      // لایهٔ legacy prisma فقط enum قدیمی ۵تایی را می‌شناسد؛ مسیر زندهٔ
      // نوشتن وضعیت، API لاراول است (/backend proxy) — اینجا فقط cast.
      status: status as unknown as PrismaOrderStatus,
      ...(status === "shipped" && trackingCode
        ? {
            shippingTrackingCode: trackingCode,
            deliveryConfirmationCode: deliveryCode,
          }
        : {}),
    },
  });
}

export async function getAdminOrderDetail(orderNumber: string) {
  if (!isDatabaseEnabled()) {
    const o = mem.adminOrders.find((x) => x.order_number === orderNumber);
    if (!o) return null;
    const shipment = mem.shipments.find((s) => s.order_number === orderNumber);
    const extras = getMemoryOrderAdminExtras(orderNumber);
    return {
      ...o,
      customer_mobile: "09121234567",
      recipient_name: o.customer,
      recipient_mobile: "09121234567",
      shipping_address: "تهران، خیابان ولیعصر، پلاک ۱۲",
      shipping_province: extras.shipping_province ?? shipment?.province ?? null,
      shipping_city: extras.shipping_city ?? shipment?.city ?? null,
      tracking_code:
        shipment?.tracking ??
        (o.status === "shipped" || o.status === "delivered"
          ? "TRK-501-A1"
          : null),
      delivery_confirmation_code:
        extras.delivery_confirmation_code ??
        (o.status === "shipped" || o.status === "delivered"
          ? "123456"
          : null),
      items: [
        {
          name: "قهوه عربیکا ۲۵۰ گرم",
          slug: "arabica-colombia",
          quantity: 2,
          unit_price: 120_000,
        },
        {
          name: "ماگ سرامیکی",
          slug: "ceramic-mug",
          quantity: 1,
          unit_price: 110_000,
        },
      ],
      supplier_shipments: [
        {
          supplier_id: 3,
          supplier_name: "رستری گلدن کافی",
          status:
            o.status === "shipped" || o.status === "delivered"
              ? "shipped"
              : "pending",
          tracking_code:
            shipment?.tracking ??
            (o.status === "shipped" || o.status === "delivered"
              ? "TRK-501-A1"
              : null),
        },
      ],
    };
  }

  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: {
      user: true,
      items: { include: { product: { include: { supplier: true } } } },
      supplierShipments: { include: { supplier: true } },
    },
  });

  if (!order) return null;

  const supplierShipmentsFromDb = order.supplierShipments.map((s) => ({
    supplier_id: s.supplierId,
    supplier_name: s.supplier.shopName,
    status: s.status as "pending" | "shipped",
    tracking_code: s.trackingCode,
  }));

  const supplierShipments =
    supplierShipmentsFromDb.length > 0
      ? supplierShipmentsFromDb
      : [...new Map(
          order.items
            .filter((i) => i.product.supplier)
            .map((i) => [
              i.supplierId,
              {
                supplier_id: i.supplierId,
                supplier_name: i.product.supplier!.shopName,
                status: "pending" as const,
                tracking_code: null,
              },
            ])
        ).values()];

  return {
    id: order.id,
    order_number: order.orderNumber,
    customer: order.user.name,
    total: order.total,
    status: order.status,
    created_at: order.createdAt.toISOString().slice(0, 10),
    items: order.items.map((i) => ({
      name: i.product.nameFa,
      slug: i.product.slug,
      quantity: i.quantity,
      unit_price: i.unitPrice,
    })),
    shipping_address: order.shippingAddress,
    customer_mobile: order.user.mobile,
    recipient_name: order.recipientName,
    recipient_mobile: order.recipientMobile,
    shipping_province: order.shippingProvince,
    shipping_city: order.shippingCity,
    tracking_code: order.shippingTrackingCode,
    delivery_confirmation_code: order.deliveryConfirmationCode,
    supplier_shipments: supplierShipments,
  };
}

function mapAdminUserRow(
  u: {
    id: number;
    name: string;
    email: string | null;
    role: string;
    isActive: boolean;
    isBanned?: boolean;
    mobile?: string | null;
    createdAt?: Date;
    province?: string | null;
    city?: string | null;
    streetAddress?: string | null;
    postalCode?: string | null;
    supplier?: { shopName: string } | null;
  }
): MockAdminUser {
  const account_status = accountStatusFromFlags(u.isActive, u.isBanned ?? false);
  return normalizeAdminUser({
    id: u.id,
    name: u.name,
    email: u.email ?? "",
    role: u.role,
    account_status,
    is_active: account_status === "active",
    mobile: u.mobile ?? undefined,
    created_at: u.createdAt?.toISOString().slice(0, 10),
    province: u.province ?? undefined,
    city: u.city ?? undefined,
    street_address: u.streetAddress ?? undefined,
    postal_code: u.postalCode ?? undefined,
    shop_name: u.supplier?.shopName,
  });
}

async function enrichAdminUsersForResponse(
  users: MockAdminUser[]
): Promise<MockAdminUser[]> {
  const siteShopName = (await getSiteSettings()).shop_name;
  return Promise.all(
    users.map((u) => enrichAdminUserShopName(u, siteShopName))
  );
}

export async function listAdminUsers(): Promise<MockAdminUser[]> {
  if (!isDatabaseEnabled()) {
    return enrichAdminUsersForResponse(
      sortAdminUsersSystemAdminFirst(
        mem.adminUsers.map((u) => normalizeAdminUser(u))
      )
    );
  }

  const rows = await prisma.user.findMany({ orderBy: { id: "desc" }, take: 100 });
  return enrichAdminUsersForResponse(
    sortAdminUsersSystemAdminFirst(rows.map((u) => mapAdminUserRow(u)))
  );
}

export async function getAdminUser(id: number): Promise<MockAdminUser | null> {
  if (!isDatabaseEnabled()) {
    const user = mem.adminUsers.find((u) => u.id === id);
    if (!user) return null;
    return enrichAdminUserShopName(
      normalizeAdminUser(user),
      (await getSiteSettings()).shop_name
    );
  }

  const row = await prisma.user.findUnique({
    where: { id },
    include: { supplier: { select: { shopName: true } } },
  });
  if (!row) return null;
  return enrichAdminUserShopName(
    mapAdminUserRow(row),
    (await getSiteSettings()).shop_name
  );
}

export type CreateAdminUserInput = {
  name: string;
  email: string;
  password: string;
  mobile?: string;
  role?: "customer" | "supplier";
  province?: string;
  city?: string;
  street_address?: string;
  postal_code?: string;
  shop_name?: string;
};

export type CreateAdminUserResult = {
  user?: MockAdminUser;
  error?:
    | "validation"
    | "duplicate_email"
    | "duplicate_mobile"
    | "shop_name_required";
};

export async function createAdminUser(
  input: CreateAdminUserInput
): Promise<CreateAdminUserResult> {
  const name = input.name?.trim() ?? "";
  const email = input.email?.trim().toLowerCase() ?? "";
  const role = input.role === "supplier" ? "supplier" : "customer";
  const shopName = input.shop_name?.trim() ?? "";
  const passwordRaw = input.password?.trim() ?? "";
  const mobile = input.mobile?.trim() || undefined;

  if (!name || !email || !passwordRaw) {
    return { error: "validation" };
  }
  if (role === "supplier" && !shopName) {
    return { error: "shop_name_required" };
  }
  const password = passwordRaw.slice(0, 128);
  if (password.length < 6) {
    return { error: "validation" };
  }

  if (!isDatabaseEnabled()) {
    if (mem.adminUsers.some((u) => u.email.toLowerCase() === email)) {
      return { error: "duplicate_email" };
    }
    if (mobile && mem.adminUsers.some((u) => u.mobile === mobile)) {
      return { error: "duplicate_mobile" };
    }

    const newId =
      mem.adminUsers.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const user = normalizeAdminUser({
      id: newId,
      name,
      email,
      role,
      account_status: "active",
      is_active: true,
      mobile,
      province: input.province?.trim() || undefined,
      city: input.city?.trim() || undefined,
      street_address: input.street_address?.trim() || undefined,
      postal_code: input.postal_code?.trim() || undefined,
      shop_name: role === "supplier" ? shopName : undefined,
      created_at: new Date().toISOString().slice(0, 10),
    });
    mem.adminUsers.unshift(user);
    return { user };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          mobile: mobile ?? null,
          passwordHash,
          role,
          province: input.province?.trim() || null,
          city: input.city?.trim() || null,
          streetAddress: input.street_address?.trim() || null,
          postalCode: input.postal_code?.trim() || null,
        },
      });

      if (role === "supplier") {
        let slug = slugify(shopName, "supplier");
        const taken = await tx.supplier.findUnique({ where: { slug } });
        if (taken) slug = `${slug}-${created.id}`;
        await tx.supplier.create({
          data: {
            userId: created.id,
            shopName,
            slug,
          },
        });
      }

      return created;
    });

    const withSupplier = await prisma.user.findUnique({
      where: { id: row.id },
      include: { supplier: { select: { shopName: true } } },
    });
    if (!withSupplier) return { error: "validation" };
    return { user: mapAdminUserRow(withSupplier) };
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code: string }).code)
        : "";
    if (code === "P2002") {
      const meta =
        err && typeof err === "object" && "meta" in err
          ? (err as { meta?: { target?: unknown } }).meta
          : undefined;
      const target = meta?.target;
      if (Array.isArray(target) && target.includes("mobile")) {
        return { error: "duplicate_mobile" };
      }
      return { error: "duplicate_email" };
    }
    throw err;
  }
}

export async function updateAdminUserAccountStatus(
  id: number,
  status: AdminUserAccountStatus
): Promise<{
  user: MockAdminUser | null;
  error?: "not_found" | "cannot_ban_admin" | "cannot_change_system_admin_status";
}> {
  const flags = accountStatusToFlags(status);

  if (!isDatabaseEnabled()) {
    const index = mem.adminUsers.findIndex((u) => u.id === id);
    if (index < 0) return { user: null, error: "not_found" };
    const current = mem.adminUsers[index];
    if (current.role === "admin" && status !== "active") {
      return { user: null, error: "cannot_change_system_admin_status" };
    }
    const updated = normalizeAdminUser({
      ...current,
      account_status: status,
      is_active: flags.isActive,
    });
    mem.adminUsers[index] = updated;
    return { user: updated };
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return { user: null, error: "not_found" };
  if (existing.role === "admin" && status !== "active") {
    return { user: null, error: "cannot_change_system_admin_status" };
  }

  const row = await prisma.user.update({
    where: { id },
    data: { isActive: flags.isActive, isBanned: flags.isBanned },
    include: { supplier: { select: { shopName: true } } },
  });
  return { user: mapAdminUserRow(row) };
}

export async function listWithdrawals(): Promise<MockWithdrawal[]> {
  if (!isDatabaseEnabled()) return mem.withdrawals;

  const rows = await prisma.withdrawal.findMany({ orderBy: { id: "desc" } });
  return rows.map((w) => ({
    id: w.id,
    supplier_name: w.supplierName,
    amount: w.amount,
    status: w.status,
    created_at: w.createdAt.toISOString().slice(0, 10),
  }));
}

export async function resolveWithdrawal(
  id: number,
  action: "approve" | "reject"
): Promise<void> {
  if (!isDatabaseEnabled()) {
    const w = mem.withdrawals.find((x) => x.id === id);
    if (w) w.status = action === "approve" ? "approved" : "rejected";
    return;
  }

  await prisma.withdrawal.update({
    where: { id },
    data: { status: action === "approve" ? "approved" : "rejected" },
  });
}

/** تا افزودن فیلد DB — وضعیت فعال بودن حساب تأمین‌کننده تأییدشده */
const supplierAccountActiveOverrides = new Map<number, boolean>();

function applySupplierAccountActiveOverride(
  app: MockSupplierApplication
): MockSupplierApplication {
  if (app.status !== "approved") return app;
  const override = supplierAccountActiveOverrides.get(app.id);
  if (override === undefined) return app;
  return { ...app, account_active: override };
}

export async function updateSupplierApplicationAccountActive(
  id: number,
  active: boolean
): Promise<{
  application: MockSupplierApplication | null;
  error?: "not_found" | "not_approved";
}> {
  if (!isDatabaseEnabled()) {
    const app = mem.supplierApplications.find((a) => a.id === id);
    if (!app) return { application: null, error: "not_found" };
    if (app.status !== "approved") {
      return { application: null, error: "not_approved" };
    }
    app.account_active = active;
    return { application: enrichSupplierApplication(app) };
  }

  const row = await prisma.supplierApplication.findUnique({ where: { id } });
  if (!row) return { application: null, error: "not_found" };
  if (row.status !== "approved") {
    return { application: null, error: "not_approved" };
  }

  supplierAccountActiveOverrides.set(id, active);
  const mapped = enrichSupplierApplication(mapSupplierApplicationFromDb(row));
  return {
    application: applySupplierAccountActiveOverride({
      ...mapped,
      account_active: active,
    }),
  };
}

export async function listSupplierApplications(): Promise<
  MockSupplierApplication[]
> {
  if (!isDatabaseEnabled()) {
    return mem.supplierApplications.map((a) =>
      applySupplierAccountActiveOverride(enrichSupplierApplication(a))
    );
  }

  const rows = await prisma.supplierApplication.findMany({
    orderBy: { createdAt: "desc" },
  });

  const fromDb = rows.map((a) =>
    applySupplierAccountActiveOverride(
      enrichSupplierApplication(mapSupplierApplicationFromDb(a))
    )
  );

  const merged = mergeSupplierApplicationsWithMockSamples(fromDb).map((a) =>
    applySupplierAccountActiveOverride(enrichSupplierApplication(a))
  );

  return merged.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function listBrands(): Promise<MockBrand[]> {
  if (!isDatabaseEnabled()) return mem.brands;

  const rows = await prisma.brand.findMany({ orderBy: { id: "asc" } });
  return rows.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    is_active: b.isActive,
  }));
}

export async function createBrand(input: {
  name: string;
  slug?: string;
  is_active?: boolean;
}): Promise<MockBrand> {
  const slug = await autoSlugFromName(input.name, "brand");
  if (!isDatabaseEnabled()) {
    const b = {
      id: Date.now(),
      name: input.name.trim(),
      slug,
      is_active: input.is_active ?? true,
    };
    mem.brands.push(b);
    return b;
  }

  const row = await prisma.brand.create({
    data: {
      name: input.name.trim(),
      slug,
      isActive: input.is_active ?? true,
    },
  });

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    is_active: row.isActive,
  };
}

export async function listCategoriesTree(): Promise<Category[]> {
  if (!isDatabaseEnabled()) {
    const { enrichCategoryTree } = await import("@/lib/server/admin-catalog");
    return enrichCategoryTree(mem.categoryTree);
  }

  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  const { preloadCategoryCatalogFromRows, enrichCategoryTree } =
    await import("@/lib/server/admin-catalog");
  preloadCategoryCatalogFromRows(rows);

  const { buildCategoryTreeFromRows } = await import("@/lib/admin-category-tree");
  const tree = buildCategoryTreeFromRows(rows);

  return enrichCategoryTree(tree);
}

export async function listTags(): Promise<MockTag[]> {
  if (!isDatabaseEnabled()) return mem.tags;
  return prisma.tag.findMany({ orderBy: { id: "asc" } });
}

export async function listBanners(): Promise<MockBanner[]> {
  if (!isDatabaseEnabled()) return mem.banners;

  const rows = await prisma.banner.findMany({ orderBy: { id: "asc" } });
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    position: b.position,
    is_active: b.isActive,
  }));
}

export async function listBlogPosts(): Promise<MockBlogPost[]> {
  if (!isDatabaseEnabled()) return mem.blogPosts;

  const rows = await prisma.blogPost.findMany({ orderBy: { id: "desc" } });
  return rows.map((b) => ({
    id: b.id,
    title: b.title,
    slug: b.slug,
    status: b.status as MockBlogPost["status"],
    published_at: b.publishedAt?.toISOString().slice(0, 10) ?? "—",
  }));
}

export async function listAttributes(): Promise<MockAttribute[]> {
  if (!isDatabaseEnabled()) return mem.attributes;

  const rows = await prisma.productAttribute.findMany({
    include: { _count: { select: { values: true } } },
  });

  return rows.map((a) => ({
    id: a.id,
    name: a.name,
    slug: a.slug,
    values_count: a._count.values,
    affects_price: false,
    is_filterable: true,
  }));
}

export async function listAttributeValues(attributeId: number) {
  if (!isDatabaseEnabled()) return mem.attributeValues[attributeId] ?? [];

  return prisma.productAttributeValue.findMany({
    where: { attributeId },
    orderBy: { id: "asc" },
  });
}

export async function createAttributeValue(
  attributeId: number,
  value: string
) {
  const { createAttributeValueDetailed } = await import(
    "@/lib/server/admin-catalog"
  );
  return createAttributeValueDetailed(attributeId, { value });
}

const DEFAULT_REVIEW_REPLY_AUTHOR = "پشتیبانی";

type ReviewDbRow = {
  id: number;
  productId: number | null;
  productName: string;
  userName: string;
  rating: number;
  comment: string | null;
  status: string;
  adminReplyAuthor: string | null;
  adminReplyBody: string | null;
  adminReplyAt: Date | null;
};

async function fetchReviewRowById(id: number): Promise<ReviewDbRow | null> {
  const rows = await prisma.$queryRaw<ReviewDbRow[]>`
    SELECT
      id,
      product_id AS "productId",
      product_name AS "productName",
      user_name AS "userName",
      rating,
      comment,
      status,
      admin_reply_author AS "adminReplyAuthor",
      admin_reply_body AS "adminReplyBody",
      admin_reply_at AS "adminReplyAt"
    FROM product_reviews
    WHERE id = ${id}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

async function listReviewRows(): Promise<ReviewDbRow[]> {
  return prisma.$queryRaw<ReviewDbRow[]>`
    SELECT
      id,
      product_id AS "productId",
      product_name AS "productName",
      user_name AS "userName",
      rating,
      comment,
      status,
      admin_reply_author AS "adminReplyAuthor",
      admin_reply_body AS "adminReplyBody",
      admin_reply_at AS "adminReplyAt"
    FROM product_reviews
    ORDER BY id DESC
  `;
}

function mapReviewRow(r: {
  id: number;
  productId: number | null;
  productName: string;
  userName: string;
  rating: number;
  comment: string | null;
  status: string;
  adminReplyAuthor?: string | null;
  adminReplyBody?: string | null;
  adminReplyAt?: Date | null;
}): MockReview {
  const replyBody = r.adminReplyBody?.trim();
  return {
    id: r.id,
    product_id: r.productId,
    product_name: r.productName,
    user_name: r.userName,
    rating: r.rating,
    comment: r.comment,
    status: r.status as MockReview["status"],
    admin_reply: replyBody
      ? {
          author: r.adminReplyAuthor?.trim() || DEFAULT_REVIEW_REPLY_AUTHOR,
          body: replyBody,
          created_at: r.adminReplyAt?.toISOString(),
          role: "admin",
        }
      : null,
  };
}

export async function listReviews(): Promise<MockReview[]> {
  if (!isDatabaseEnabled()) return mem.reviews;

  try {
    const rows = await listReviewRows();
    return rows.map((r) => mapReviewRow(r));
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2022"
    ) {
      const rows = await prisma.productReview.findMany({
        orderBy: { id: "desc" },
      });
      return rows.map((r) => mapReviewRow(r));
    }
    throw err;
  }
}

export async function updateReviewStatus(
  id: number,
  status: MockReview["status"]
): Promise<MockReview | null> {
  if (!["pending", "approved", "rejected"].includes(status)) return null;

  if (!isDatabaseEnabled()) {
    const idx = mem.reviews.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    mem.reviews[idx] = { ...mem.reviews[idx], status };
    return mem.reviews[idx];
  }

  const row = await prisma.productReview.update({
    where: { id },
    data: { status },
  });
  return mapReviewRow(row);
}

export async function replyToReview(
  id: number,
  body: string,
  author = DEFAULT_REVIEW_REPLY_AUTHOR
): Promise<MockReview | null> {
  const text = body.trim();
  if (!text) return null;

  const replyAuthor = author.trim() || DEFAULT_REVIEW_REPLY_AUTHOR;
  const now = new Date();

  if (!isDatabaseEnabled()) {
    const idx = mem.reviews.findIndex((r) => r.id === id);
    if (idx < 0) return null;
    const review = mem.reviews[idx];
    if (review.status !== "approved") return null;
    mem.reviews[idx] = {
      ...review,
      admin_reply: {
        author: replyAuthor,
        body: text,
        created_at: now.toISOString(),
        role: "admin",
      },
    };
    return mem.reviews[idx];
  }

  const current = await fetchReviewRowById(id);
  if (!current || current.status !== "approved") return null;

  const affected = await prisma.$executeRaw`
    UPDATE product_reviews
    SET
      admin_reply_author = ${replyAuthor},
      admin_reply_body = ${text},
      admin_reply_at = ${now}
    WHERE id = ${id} AND status = 'approved'
  `;
  if (!affected) return null;
  const row = await fetchReviewRowById(id);
  return row ? mapReviewRow(row) : null;
}

export async function deleteReview(id: number): Promise<boolean> {
  if (!isDatabaseEnabled()) {
    const idx = mem.reviews.findIndex((r) => r.id === id);
    if (idx < 0) return false;
    mem.reviews.splice(idx, 1);
    return true;
  }

  await prisma.productReview.delete({ where: { id } });
  return true;
}

export async function listFlashSales(): Promise<MockFlashSale[]> {
  if (!isDatabaseEnabled()) return mem.flashSales;

  const rows = await prisma.flashSale.findMany({ orderBy: { id: "desc" } });
  return rows.map((f) => mapFlashSaleRow(f));
}

function mapFlashSaleRow(f: {
  id: number;
  productName: string;
  discountPercent: number;
  saleQuantity: number;
  soldQuantity: number;
  startsAt: Date;
  endsAt: Date;
  isActive: boolean;
}): MockFlashSale {
  return {
    id: f.id,
    product_name: f.productName,
    discount_percent: f.discountPercent,
    sale_quantity: f.saleQuantity,
    sold_quantity: f.soldQuantity ?? 0,
    starts_at: f.startsAt.toISOString().slice(0, 10),
    ends_at: f.endsAt.toISOString().slice(0, 10),
    is_active: f.isActive,
  };
}

function parseFlashSaleQuantity(value: number): number {
  const qty = Math.round(value);
  if (!Number.isFinite(qty) || qty < 1) {
    throw new Error("invalid_flash_sale_quantity");
  }
  return qty;
}

async function assertFlashSaleQuantityWithinStock(
  productName: string,
  saleQuantity: number
): Promise<void> {
  if (!isDatabaseEnabled()) return;

  const product = await prisma.product.findFirst({
    where: { nameFa: productName },
    select: { stock: true },
  });
  if (product && saleQuantity > product.stock) {
    throw new Error("flash_sale_quantity_exceeds_stock");
  }
}

export async function createFlashSale(input: {
  product_name: string;
  discount_percent: number;
  sale_quantity: number;
  starts_at: string;
  ends_at: string;
  is_active?: boolean;
}): Promise<MockFlashSale> {
  const productName = input.product_name.trim();
  if (!productName) {
    throw new Error("invalid_flash_sale_input");
  }

  const discount = Math.round(input.discount_percent);
  if (discount < 1 || discount > 99) {
    throw new Error("invalid_flash_sale_input");
  }

  const startsAt = new Date(input.starts_at);
  const endsAt = new Date(input.ends_at);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    throw new Error("invalid_flash_sale_input");
  }
  if (startsAt > endsAt) {
    throw new Error("invalid_flash_sale_dates");
  }

  const saleQuantity = parseFlashSaleQuantity(input.sale_quantity);
  await assertFlashSaleQuantityWithinStock(productName, saleQuantity);

  if (!isDatabaseEnabled()) {
    const duplicate = mem.flashSales.some(
      (s) => s.product_name.trim() === productName && s.is_active
    );
    if (duplicate) throw new Error("flash_sale_exists");

    const row: MockFlashSale = {
      id: Date.now(),
      product_name: productName,
      discount_percent: discount,
      sale_quantity: saleQuantity,
      sold_quantity: 0,
      starts_at: startsAt.toISOString().slice(0, 10),
      ends_at: endsAt.toISOString().slice(0, 10),
      is_active: input.is_active ?? true,
    };
    mem.flashSales.unshift(row);
    return row;
  }

  const existing = await prisma.flashSale.findFirst({
    where: { productName, isActive: true },
  });
  if (existing) throw new Error("flash_sale_exists");

  const row = await prisma.flashSale.create({
    data: {
      productName,
      discountPercent: discount,
      saleQuantity,
      startsAt,
      endsAt,
      isActive: input.is_active ?? true,
    },
  });
  return mapFlashSaleRow(row);
}

export async function updateFlashSale(
  id: number,
  input: {
    discount_percent: number;
    sale_quantity: number;
    starts_at: string;
    ends_at: string;
    is_active?: boolean;
  }
): Promise<MockFlashSale> {
  const discount = Math.round(input.discount_percent);
  if (discount < 1 || discount > 99) {
    throw new Error("invalid_flash_sale_input");
  }

  const startsAt = new Date(input.starts_at);
  const endsAt = new Date(input.ends_at);
  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
    throw new Error("invalid_flash_sale_input");
  }
  if (startsAt > endsAt) {
    throw new Error("invalid_flash_sale_dates");
  }

  const saleQuantity = parseFlashSaleQuantity(input.sale_quantity);

  if (!isDatabaseEnabled()) {
    const idx = mem.flashSales.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error("flash_sale_not_found");
    const current = mem.flashSales[idx];
    const row: MockFlashSale = {
      ...current,
      discount_percent: discount,
      sale_quantity: saleQuantity,
      starts_at: startsAt.toISOString().slice(0, 10),
      ends_at: endsAt.toISOString().slice(0, 10),
      is_active: input.is_active ?? current.is_active,
    };
    mem.flashSales[idx] = row;
    return row;
  }

  const current = await prisma.flashSale.findUnique({ where: { id } });
  if (!current) throw new Error("flash_sale_not_found");
  await assertFlashSaleQuantityWithinStock(
    current.productName,
    saleQuantity
  );

  try {
    const row = await prisma.flashSale.update({
      where: { id },
      data: {
        discountPercent: discount,
        saleQuantity,
        startsAt,
        endsAt,
        ...(input.is_active !== undefined
          ? { isActive: input.is_active }
          : {}),
      },
    });
    return mapFlashSaleRow(row);
  } catch {
    throw new Error("flash_sale_not_found");
  }
}

export async function saveContactMessage(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  userId?: number;
}) {
  if (!isDatabaseEnabled()) return { id: Date.now() };

  const row = await prisma.contactMessage.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject,
      message: input.message,
      userId: input.userId,
    },
  });

  return { id: row.id };
}

export type CreateAdminSupplierInput = {
  full_name: string;
  national_id: string;
  shop_name: string;
  mobile: string;
  email: string;
  cooperation_role_id: number;
  cooperation_role_label: string;
  address?: string;
  province?: string;
  city?: string;
  postal_code?: string;
  documents?: { label: string; url: string }[];
};

export type CreateAdminSupplierResult = {
  application?: MockSupplierApplication;
  error?: "validation";
};

export async function createAdminSupplierApplication(
  input: CreateAdminSupplierInput
): Promise<CreateAdminSupplierResult> {
  const full_name = input.full_name?.trim() ?? "";
  const national_id = input.national_id?.trim() ?? "";
  const shop_name = input.shop_name?.trim() ?? "";
  const mobile = input.mobile?.trim() ?? "";
  const email = input.email?.trim() ?? "";

  const cooperation_role_label = input.cooperation_role_label?.trim() ?? "";

  if (
    !full_name ||
    !national_id ||
    !shop_name ||
    !mobile ||
    !email ||
    !input.cooperation_role_id ||
    !cooperation_role_label ||
    !input.province?.trim() ||
    !input.city?.trim() ||
    !input.address?.trim()
  ) {
    return { error: "validation" };
  }

  const province = input.province?.trim() ?? "";
  const city = input.city?.trim() ?? "";
  const street = input.address?.trim() ?? "";
  const postal = input.postal_code?.trim() ?? "";

  const legacy: Record<string, string> = {
    full_name,
    national_id,
    shop_name,
    mobile,
    email,
    province,
    city,
    address: street,
    postal_code: postal,
  };

  if (!isDatabaseEnabled()) {
    const app: MockSupplierApplication = {
      id: Date.now(),
      full_name,
      national_id,
      shop_name,
      status: "pending",
      created_at: new Date().toISOString().slice(0, 10),
      mobile,
      email,
      province: province || undefined,
      city: city || undefined,
      postal_code: postal || undefined,
      street_address: street || undefined,
      address: street || undefined,
      cooperation_role: cooperation_role_label,
      documents: input.documents?.length ? input.documents : undefined,
    };
    mem.supplierApplications.unshift(app);
    return { application: app };
  }

  const row = await prisma.supplierApplication.create({
    data: {
      fullName: full_name,
      nationalId: national_id,
      mobile,
      email,
      shopName: shop_name,
      province: province || null,
      city: city || null,
      shopAddress: street || null,
      status: "pending",
    },
  });

  return {
    application: {
      ...mapSupplierApplicationFromDb(row),
      postal_code: postal || undefined,
      cooperation_role: cooperation_role_label,
      documents: input.documents?.length ? input.documents : undefined,
    },
  };
}

export async function createSupplierApplication(
  input: Record<string, string>
) {
  const result = await createAdminSupplierApplication({
    full_name: input.full_name ?? "",
    national_id: input.national_id ?? "",
    shop_name: input.shop_name ?? "",
    mobile: input.mobile ?? "",
    email: input.email ?? "",
    province: input.province,
    city: input.city,
    address: input.address,
    cooperation_role_id: Number(input.cooperation_role_id) || 0,
    cooperation_role_label: input.cooperation_role_label ?? "",
  });
  if (result.error || !result.application) {
    throw new Error("validation");
  }
  return result.application;
}
