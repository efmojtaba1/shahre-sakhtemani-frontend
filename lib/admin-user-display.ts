import type { MockAdminUser } from "@/data/mock-panel-data";

export function formatAdminUserAddress(user: MockAdminUser): string | undefined {
  const parts = [user.province, user.city, user.street_address].filter(Boolean);
  return parts.length > 0 ? parts.join("، ") : undefined;
}

export function adminUserRoleLabel(
  role: string,
  t: (key: string) => string
): string {
  const labels: Record<string, string> = {
    customer: t("admin.customer"),
    user: t("admin.roleUser"),
    seller: t("admin.roleSeller"),
    supplier: t("admin.roleSupplier"),
    admin: t("admin.roleAdmin"),
    super_admin: t("admin.roleSuperAdmin"),
  };
  return labels[role.trim().toLowerCase().replace(/[\s-]+/g, "_")] ?? role;
}

/** برچسب فیلد فروشگاه — برای مدیر: نام وبسایت */
export function adminUserShopFieldLabel(
  role: string,
  t: (key: string) => string
): string {
  return role === "admin" ? t("admin.websiteName") : t("admin.shopName");
}

/** مقدار فیلد فروشگاه — مدیر: نام فروشگاه سایت */
export function resolveAdminUserShopDisplay(
  user: Pick<MockAdminUser, "role" | "shop_name">,
  siteShopName?: string
): string | undefined {
  if (user.role === "admin") {
    return user.shop_name ?? siteShopName;
  }
  if (user.role === "supplier") {
    return user.shop_name;
  }
  return undefined;
}

export async function enrichAdminUserShopName(
  user: MockAdminUser,
  siteShopName?: string
): Promise<MockAdminUser> {
  if (user.role !== "admin") return user;
  const shop_name = user.shop_name ?? siteShopName;
  return shop_name ? { ...user, shop_name } : user;
}
