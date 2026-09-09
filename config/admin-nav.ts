/**
 * CITY admin sidebar navigation — الگوی Coffeshop (گروه‌بندی‌شده).
 * فونت/آیکون‌ها ساده (ایموجی/inline svg) — بدون SvgSprite خارجی.
 */

export type NavItem = { href: string; label: string; icon: string };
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
      { href: "/admin/flash-sales", label: "فروش‌های ویژه", icon: "⚡" },
    ],
  },
  {
    id: "commerce",
    label: "فروش و سفارش‌ها",
    icon: "🛒",
    items: [
      { href: "/admin/products", label: "محصولات", icon: "📦" },
      { href: "/admin/orders", label: "سفارش‌ها", icon: "🧾" },
      { href: "/admin/shipments", label: "مرسولات", icon: "🚚" },
    ],
  },
  {
    id: "users",
    label: "کاربران و فروشندگان",
    icon: "👥",
    items: [
      { href: "/admin/users", label: "کاربران", icon: "👤" },
      { href: "/admin/suppliers", label: "فروشندگان", icon: "🏭" },
      { href: "/admin/roles", label: "نقش‌ها و دسترسی‌ها", icon: "🛡" },
    ],
  },
  {
    id: "content",
    label: "محتوا و تعامل",
    icon: "📝",
    items: [
      { href: "/admin/inquiries", label: "استعلام‌ها", icon: "📋" },
      { href: "/admin/tickets", label: "تیکت‌ها", icon: "💬" },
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
    ],
  },
];

export const ADMIN_ALL_HREFS: string[] = [
  ...ADMIN_STANDALONE_NAV.map((i) => i.href),
  ...ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href)),
];

/** فعال بودن مسیر: دقیق یا زیرمجموعه — بدون تداخل با خواهرِ مشخص‌تر */
export function isAdminNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (!pathname.startsWith(`${href}/`)) return false;
  const hasMoreSpecific = ADMIN_ALL_HREFS.some(
    (other) =>
      other !== href &&
      other.length > href.length &&
      (pathname === other || pathname.startsWith(`${other}/`)),
  );
  return !hasMoreSpecific;
}

/** گروه شامل مسیر فعال */
export function findActiveGroupId(pathname: string): string | null {
  for (const group of ADMIN_NAV_GROUPS) {
    if (group.items.some((item) => isAdminNavActive(pathname, item.href))) {
      return group.id;
    }
  }
  return null;
}
