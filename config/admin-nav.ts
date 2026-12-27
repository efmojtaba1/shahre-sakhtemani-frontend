/**
 * CITY admin sidebar navigation — union of Coffeshop panels + CITY-only pages.
 * همه صفحات موجود؛ هیچ لینکی حذف نشده.
 */

export type NavItem = { href: string; label: string; icon: string; iconId?: string };
export type NavGroup = { id: string; label: string; icon: string; items: NavItem[] };

export const ADMIN_STANDALONE_NAV: NavItem[] = [
  { href: "/admin", label: "داشبورد", icon: "📊" },
];

export const ADMIN_NAV_GROUPS: NavGroup[] = [
  {
    id: "catalog",
    label: "پیش‌نیازهای محصول",
    icon: "🧱",
    items: [
      { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: "🗂️" },
      { href: "/admin/brands", label: "برندها", icon: "🏷️" },
      { href: "/admin/attributes", label: "ویژگی‌ها", icon: "⚙️" },
      { href: "/admin/tags", label: "تگ‌ها", icon: "🏷" },
      { href: "/admin/locations", label: "موقعیت‌ها", icon: "📍" },
    ],
  },
  {
    id: "products",
    label: "مدیریت محصولات",
    icon: "📦",
    items: [
      { href: "/admin/products", label: "لیست محصولات", icon: "📦" },
      { href: "/admin/products/new", label: "ایجاد محصول", icon: "➕" },
      { href: "/admin/product-pending", label: "محصولات در انتظار تأیید", icon: "⏳" },
      { href: "/admin/flash-sales", label: "فروش‌های ویژه", icon: "⚡" },
      { href: "/admin/purchase-list", label: "لیست خرید محصولات", icon: "🛍" },
      { href: "/admin/purchase-orders?new=1", label: "ثبت فاکتور خرید", icon: "🧾" },
      { href: "/admin/product-prices", label: "تغییر قیمت محصولات", icon: "💰" },
    ],
  },
  {
    id: "commerce",
    label: "فروش و سفارش‌ها",
    icon: "🛒",
    items: [
      { href: "/admin/pos", label: "فروش حضوری", icon: "🏷" },
      { href: "/admin/orders", label: "سفارش‌ها", icon: "🧾" },
      { href: "/admin/shipments", label: "مرسولات", icon: "🚚" },
      { href: "/admin/refunds", label: "درخواست‌های مرجوعی", icon: "↩️" },
      { href: "/admin/issued-invoices", label: "فاکتورها", icon: "📑" },
      { href: "/admin/shipping-routes", label: "روش‌ها و تعرفهٔ ارسال", icon: "🗺" },
      { href: "/admin/manifests", label: "ارسال گروهی سفارش", icon: "📦" },
      { href: "/admin/shipping-requests", label: "استعلام کرایه باربری", icon: "🚛" },
    ],
  },
  {
    id: "users",
    label: "کاربران و فروشندگان",
    icon: "👥",
    items: [
      { href: "/admin/users", label: "کاربران", icon: "👤" },
      { href: "/admin/suppliers", label: "درخواست‌های همکاری", icon: "📝" },
      { href: "/admin/suppliers/partners", label: "همکاران", icon: "🤝" },
      { href: "/admin/parties", label: "طرف حساب ها", icon: "🏢" },
      { href: "/admin/roles", label: "نقش‌ها و دسترسی‌ها", icon: "🛡" },
    ],
  },
  {
    id: "content",
    label: "محتوا و تعامل",
    icon: "📝",
    items: [
      { href: "/admin/banners", label: "بنرها و اسلایدرها", icon: "🖼️" },
      { href: "/admin/posts", label: "وبلاگ", icon: "📝" },
      { href: "/admin/reviews", label: "دیدگاه‌ها", icon: "⭐" },
      { href: "/admin/inquiries", label: "استعلام‌ها", icon: "📋" },
      { href: "/admin/export-requests", label: "درخواست‌های صادرات", icon: "🚢" },
      { href: "/admin/support", label: "پشتیبانی", icon: "", iconId: "customer-support" },
      { href: "/admin/discount-codes", label: "کدهای تخفیف", icon: "🎟" },
    ],
  },
  {
    id: "system",
    label: "سیستم و مالی",
    icon: "⚙️",
    items: [
      { href: "/admin/market-prices", label: "قیمت روز", icon: "💹" },
      { href: "/admin/withdrawals", label: "برداشت‌ها", icon: "💳" },
      { href: "/admin/analytics", label: "تحلیل‌ها", icon: "📈" },
      { href: "/admin/settings", label: "تنظیمات کلی", icon: "🛠️" },
      { href: "/admin/audit-logs", label: "لاگ‌های سیستم", icon: "🗄" },
    ],
  },
  {
    id: "accounting",
    label: "حسابداری و مالی",
    icon: "🧮",
    items: [
      { href: "/admin/accounting", label: "گزارش‌های حسابداری", icon: "📚" },
      { href: "/admin/tax", label: "مالیات و اظهارنامه", icon: "🧾" },
      { href: "/admin/inventory", label: "انبار و ارزش‌گذاری", icon: "📦" },
      { href: "/admin/inventory/stock-counts", label: "انبارگردانی", icon: "📋" },
      { href: "/admin/pos-shifts", label: "شیفت صندوق POS", icon: "🕐" },
      { href: "/admin/bank-reconciliation", label: "تطبیق بانکی", icon: "🏦" },
      { href: "/admin/installments", label: "اقساط و چک‌ها", icon: "🧷" },
    ],
  },
];

export const ADMIN_ALL_HREFS: string[] = [
  ...ADMIN_STANDALONE_NAV.map((i) => i.href),
  ...ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href)),
];

/**
 * مسیر لینک بدون query/hash.
 * بعضی آیتم‌ها با پارامتر باز می‌شوند (مثل «ثبت فاکتور خرید» → ?new=1) و
 * `usePathname` هیچ‌وقت query را برنمی‌گرداند؛ مقایسه با href خام باعث می‌شد
 * آیتم هیچ‌وقت فعال نشود و گروهش بسته بماند.
 */
function navHrefPath(href: string): string {
  return href.split(/[?#]/)[0];
}

export function isAdminNavActive(pathname: string, href: string): boolean {
  const basePath = navHrefPath(href);
  if (pathname === basePath) return true;
  if (!pathname.startsWith(`${basePath}/`)) return false;
  const hasMoreSpecific = ADMIN_ALL_HREFS.some((other) => {
    const otherPath = navHrefPath(other);
    return (
      otherPath !== basePath &&
      otherPath.length > basePath.length &&
      (pathname === otherPath || pathname.startsWith(`${otherPath}/`))
    );
  });
  return !hasMoreSpecific;
}

export function findActiveGroupId(pathname: string): string | null {
  for (const group of ADMIN_NAV_GROUPS) {
    if (group.items.some((item) => isAdminNavActive(pathname, item.href))) {
      return group.id;
    }
  }
  return null;
}
