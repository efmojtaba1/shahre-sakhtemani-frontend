import type { MockFlashSale } from "@/data/mock-panel-data";

export type FlashSaleDisplayStatus =
  | "none"
  | "scheduled"
  | "active"
  | "expired"
  | "inactive";

function parseDateOnly(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function getFlashSaleDisplayStatus(
  sale: MockFlashSale | undefined,
  now = new Date()
): FlashSaleDisplayStatus {
  if (!sale) return "none";
  if (!sale.is_active) return "inactive";

  const start = parseDateOnly(sale.starts_at);
  const end = parseDateOnly(sale.ends_at);
  end.setHours(23, 59, 59, 999);

  if (now < start) return "scheduled";
  if (now > end) return "expired";
  return "active";
}

/** کلید StatusBadge — از استایل‌های موجود */
export function flashSaleStatusBadgeKey(
  status: FlashSaleDisplayStatus
): string {
  switch (status) {
    case "scheduled":
      return "pending";
    case "active":
      return "active";
    case "expired":
      return "cancelled";
    case "inactive":
      return "inactive";
    case "none":
      return "inactive";
  }
}

export function flashSaleStatusLabel(
  status: FlashSaleDisplayStatus,
  t: (key: string) => string
): string {
  return t(`admin.flashSale.status.${status}`);
}

/** تطابق دقیق نام محصول با رکورد فروش ویژه */
export function flashSaleProductNamesMatch(
  saleProductName: string,
  productName: string
): boolean {
  const saleKey = saleProductName.trim().toLowerCase();
  const productKey = productName.trim().toLowerCase();
  return saleKey.length > 0 && productKey.length > 0 && saleKey === productKey;
}

/** آخرین فروش ویژه مرتبط با محصول — اولویت با رکورد فعال */
export function resolveFlashSaleForProduct(
  sales: MockFlashSale[],
  productName: string
): MockFlashSale | undefined {
  const matches = sales.filter((s) =>
    flashSaleProductNamesMatch(s.product_name, productName)
  );
  if (matches.length === 0) return undefined;
  return matches.find((s) => s.is_active) ?? matches[0];
}

export function hasActiveFlashSaleForProduct(
  sales: MockFlashSale[],
  productName: string
): boolean {
  const key = productName.trim().toLowerCase();
  return sales.some(
    (s) => s.is_active && s.product_name.trim().toLowerCase() === key
  );
}

export function hasFlashSaleForProduct(
  sales: MockFlashSale[],
  productName: string
): boolean {
  return resolveFlashSaleForProduct(sales, productName) !== undefined;
}

/** قیمت پس از اعمال درصد تخفیف فروش ویژه — رند به عدد صحیح */
export function computeFlashSalePrice(
  productPrice: number,
  discountPercent: number
): number {
  const pct = Math.min(99, Math.max(0, Math.round(discountPercent)));
  const base = Math.round(productPrice);
  if (base <= 0 || pct <= 0) return base;
  return Math.round((base * (100 - pct)) / 100);
}
