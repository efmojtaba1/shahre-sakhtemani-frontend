/**
 * CITY supplier sidebar navigation.
 *
 * پنل تامین‌کننده همان شل و ظاهر پنل ادمین را دارد، اما دامنه‌اش فقط
 * فروشگاه خود تامین‌کننده است. هیچ‌کدام از آیتم‌های سراسری ادمین
 * (کاربران، نقش‌ها، کاتالوگ، حسابداری، تنظیمات کلی و ...) اینجا نمی‌آید.
 */

export type SupplierNavItem = { href: string; label: string; icon: string };
export type SupplierNavGroup = {
  id: string;
  label: string;
  icon: string;
  items: SupplierNavItem[];
};

export const SUPPLIER_STANDALONE_NAV: SupplierNavItem[] = [
  { href: "/", label: "بازگشت به فروشگاه", icon: "🏠" },
  { href: "/supplier", label: "داشبورد", icon: "📊" },
];

export const SUPPLIER_NAV_GROUPS: SupplierNavGroup[] = [
  {
    id: "supplier-orders",
    label: "سفارش‌ها و فروش",
    icon: "🧾",
    items: [
      { href: "/supplier/orders", label: "سفارش‌ها", icon: "📦" },
      { href: "/supplier/manifests", label: "تحویل به باربری", icon: "📋" },
      { href: "/supplier/shipping-requests", label: "استعلام کرایه باربری", icon: "🚛" },
      { href: "/supplier/settlements", label: "تسویه و کیف پول", icon: "💰" },
    ],
  },
  {
    id: "supplier-products",
    label: "محصولات من",
    icon: "🧱",
    items: [{ href: "/supplier/products", label: "محصولات", icon: "📦" }],
  },
  {
    id: "supplier-shop",
    label: "فروشگاه من",
    icon: "🏪",
    items: [
      { href: "/supplier/settings", label: "تنظیمات فروشگاه", icon: "⚙️" },
      { href: "/supplier/location", label: "موقعیت ارسال", icon: "📍" },
      { href: "/supplier/warehouse", label: "انبارها", icon: "🏭" },
    ],
  },
  {
    id: "supplier-reports",
    label: "گزارش‌ها",
    icon: "📈",
    items: [{ href: "/supplier/analytics", label: "تحلیل فروش", icon: "📈" }],
  },
  {
    id: "supplier-support",
    label: "پشتیبانی",
    icon: "💬",
    items: [
      { href: "/supplier/tickets", label: "تیکت‌ها", icon: "💬" },
      { href: "/supplier/register", label: "درخواست همکاری", icon: "📝" },
    ],
  },
];

export const SUPPLIER_ALL_HREFS: string[] = [
  ...SUPPLIER_STANDALONE_NAV.map((i) => i.href),
  ...SUPPLIER_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href)),
];

/** همان منطق پنل ادمین: دقیق‌ترین href برنده است */
export function isSupplierNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (!pathname.startsWith(`${href}/`)) return false;
  const hasMoreSpecific = SUPPLIER_ALL_HREFS.some(
    (other) =>
      other !== href &&
      other.length > href.length &&
      (pathname === other || pathname.startsWith(`${other}/`)),
  );
  return !hasMoreSpecific;
}

export function findActiveSupplierGroupId(pathname: string): string | null {
  for (const group of SUPPLIER_NAV_GROUPS) {
    if (group.items.some((item) => isSupplierNavActive(pathname, item.href))) {
      return group.id;
    }
  }
  return null;
}
