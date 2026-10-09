import type { UserRole } from "@/types/models";

export interface NavItem {
  href: string;
  /** کلید ترجمه — مثلاً dashboard.nav.products */
  labelKey: string;
  icon: string;
}

export interface NavGroup {
  id: string;
  labelKey: string;
  icon: string;
  items: NavItem[];
}

/** لینک بازگشت به فروشگاه — بالای سایدبار پنل کاربر */
export const USER_STANDALONE_NAV: NavItem[] = [
  { href: "/", labelKey: "dashboard.nav.backToShop", icon: "home" },
];

export const USER_NAV: NavItem[] = [
  { href: "/profile", labelKey: "dashboard.nav.profile", icon: "user" },
  { href: "/orders", labelKey: "dashboard.nav.myOrders", icon: "shopping-bag" },
  { href: "/tickets", labelKey: "dashboard.nav.tickets", icon: "chat-bubble-left-ellipsis" },
  { href: "/wallet", labelKey: "dashboard.nav.wallet", icon: "shopping-cart" },
  {
    href: "/supplier-request",
    labelKey: "dashboard.nav.supplierRequest",
    icon: "briefcase",
  },
];

export const SUPPLIER_NAV: NavItem[] = [
  { href: "/supplier/dashboard", labelKey: "dashboard.nav.dashboard", icon: "home" },
  { href: "/supplier/orders", labelKey: "dashboard.nav.orders", icon: "shopping-bag" },
  {
    href: "/supplier/settlements",
    labelKey: "dashboard.nav.settlements",
    icon: "document-text",
  },
  { href: "/supplier/products", labelKey: "dashboard.nav.products", icon: "shopping-cart" },
  {
    href: "/supplier/settings",
    labelKey: "dashboard.nav.shopSettings",
    icon: "cog-6-tooth",
  },
  { href: "/supplier/location", labelKey: "dashboard.nav.location", icon: "map-pin" },
  { href: "/supplier/analytics", labelKey: "dashboard.nav.analytics", icon: "Activity" },
  { href: "/supplier/tickets", labelKey: "dashboard.nav.tickets", icon: "chat-bubble-left-ellipsis" },
];

/** لینک‌های مستقل بالای سایدبار ادمین */
export const ADMIN_STANDALONE_NAV: NavItem[] = [
  { href: "/", labelKey: "dashboard.nav.backToShop", icon: "storefront" },
  {
    href: "/admin/dashboard",
    labelKey: "dashboard.nav.dashboard",
    icon: "layout-dashboard",
  },
];

/** لینک‌های مستقل پایین منو (بدون گروه) — پشتیبانی و تنظیمات */
export const ADMIN_BOTTOM_NAV: NavItem[] = [
  {
    href: "/admin/tickets",
    labelKey: "dashboard.nav.tickets",
    icon: "chat-bubble-left-ellipsis",
  },
  {
    href: "/admin/settings",
    labelKey: "dashboard.nav.settings",
    icon: "cog-6-tooth",
  },
];

/** منوی گروه‌بندی‌شده پنل ادمین */
export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    id: "users",
    labelKey: "dashboard.nav.groups.users",
    icon: "users",
    items: [
      { href: "/admin/users", labelKey: "dashboard.nav.users", icon: "user" },
      {
        href: "/admin/users/suppliers",
        labelKey: "dashboard.nav.suppliers",
        icon: "briefcase",
      },
      {
        href: "/admin/users/partners",
        labelKey: "dashboard.nav.partnersList",
        icon: "users",
      },
      {
        href: "/admin/roles",
        labelKey: "dashboard.nav.rolesAndPermissions",
        icon: "shield-check",
      },
    ],
  },
  {
    id: "product-prerequisites",
    labelKey: "dashboard.nav.groups.productPrerequisites",
    icon: "boxes",
    items: [
      {
        href: "/admin/attributes",
        labelKey: "dashboard.nav.attributes",
        icon: "adjustments-horizontal",
      },
      {
        href: "/admin/categories",
        labelKey: "dashboard.nav.categories",
        icon: "rectangle-stack",
      },
      { href: "/admin/brands", labelKey: "dashboard.nav.brands", icon: "star" },
      { href: "/admin/tags", labelKey: "dashboard.nav.tags", icon: "tag" },
      {
        href: "/admin/shipping-rules",
        labelKey: "dashboard.nav.shippingRules",
        icon: "package-check",
      },
    ],
  },
  {
    id: "product-management",
    labelKey: "dashboard.nav.groups.productManagement",
    icon: "cube",
    items: [
      {
        href: "/admin/products",
        labelKey: "dashboard.nav.products",
        icon: "layout-list",
      },
      {
        href: "/admin/products/pending",
        labelKey: "dashboard.nav.productsPending",
        icon: "hourglass",
      },
      {
        href: "/admin/products/new",
        labelKey: "dashboard.nav.productsNew",
        icon: "plus",
      },
      {
        href: "/admin/flash-sales",
        labelKey: "dashboard.nav.flashSales",
        icon: "clock-fading",
      },
      {
        href: "/admin/purchase-list",
        labelKey: "dashboard.nav.purchaseList",
        icon: "shopping-cart",
      },
      {
        href: "/admin/reviews",
        labelKey: "dashboard.nav.reviews",
        icon: "star",
      },
    ],
  },
  {
    id: "orders",
    labelKey: "dashboard.nav.groups.orders",
    icon: "truck",
    items: [
      { href: "/admin/orders", labelKey: "dashboard.nav.orders", icon: "queue-list" },
      {
        href: "/admin/shipments",
        labelKey: "dashboard.nav.shipments",
        icon: "package-check",
      },
      {
        href: "/admin/locations",
        labelKey: "dashboard.nav.locations",
        icon: "globe-asia-australia",
      },
    ],
  },
  {
    id: "finance",
    labelKey: "dashboard.nav.groups.finance",
    icon: "chart",
    items: [
      {
        href: "/admin/financials/withdrawals",
        labelKey: "dashboard.nav.withdrawals",
        icon: "arrow-left-right",
      },
      {
        href: "/admin/financials/analytics",
        labelKey: "dashboard.nav.auditLogs",
        icon: "Activity",
      },
    ],
  },
  {
    id: "content",
    labelKey: "dashboard.nav.groups.content",
    icon: "layout-list",
    items: [
      { href: "/admin/banners", labelKey: "dashboard.nav.banners", icon: "rectangle-stack" },
      { href: "/admin/posts", labelKey: "dashboard.nav.posts", icon: "document-text" },
    ],
  },
  {
    id: "coupons",
    labelKey: "dashboard.nav.groups.coupons",
    icon: "tag",
    items: [
      {
        href: "/admin/discount-codes",
        labelKey: "dashboard.nav.discountCodesList",
        icon: "layout-list",
      },
      {
        href: "/admin/discount-codes/new",
        labelKey: "dashboard.nav.discountCodesNew",
        icon: "plus",
      },
    ],
  },
];

/** فهرست تخت — سازگاری با کدهای قدیمی */
export const ADMIN_NAV: NavItem[] = [
  ...ADMIN_STANDALONE_NAV,
  ...ADMIN_NAV_GROUPS.flatMap((g) => g.items),
  ...ADMIN_BOTTOM_NAV,
];

export const PANEL_ROLES: Record<string, UserRole[]> = {
  user: ["customer"],
  supplier: ["supplier"],
  admin: ["admin"],
};
