import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";
import { intlLocaleForNumbers } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";

export function isValidShippingMapZone(
  zone: AdminProductShippingMapZone | null | undefined
): zone is AdminProductShippingMapZone {
  if (!zone) return false;
  if (zone.type === "circle") {
    const [lng, lat] = zone.center;
    return (
      Number.isFinite(lng) &&
      Number.isFinite(lat) &&
      zone.radius_m > 0
    );
  }
  return zone.coordinates.length >= 3;
}

/** نقطه نماینده محدوده (مرکز دایره یا میانگین چندضلعی) */
export function getShippingMapZoneCenter(
  zone: AdminProductShippingMapZone
): { lat: number; lng: number } {
  if (zone.type === "circle") {
    return { lat: zone.center[1], lng: zone.center[0] };
  }
  const n = zone.coordinates.length;
  let lat = 0;
  let lng = 0;
  for (const [x, y] of zone.coordinates) {
    lng += x;
    lat += y;
  }
  return { lat: lat / n, lng: lng / n };
}

export function formatShippingMapZoneSummary(
  zone: AdminProductShippingMapZone,
  t: (key: string, vars?: Record<string, string | number>) => string,
  /** زبان سایت — ارقام هم مطابق آن نمایش داده می‌شوند (فارسی → ۱۷) */
  locale?: LocaleCode
): string {
  // Intl با ارقام هر زبان: فارسی/عربی ارقام بومی، انگلیسی لاتین؛ صفر اعشار هم حذف می‌شود (۱۷ به‌جای ۱۷.۰)
  const num = (value: number, maxFractionDigits: number) =>
    new Intl.NumberFormat(intlLocaleForNumbers(locale ?? "en"), { maximumFractionDigits: maxFractionDigits }).format(value);

  if (zone.type === "circle") {
    return t("admin.catalog.mapZoneCircleSummary", {
      km: num(zone.radius_m / 1000, 1),
    });
  }
  return t("admin.catalog.mapZonePolygonSummary", {
    count: num(zone.coordinates.length, 0),
  });
}
