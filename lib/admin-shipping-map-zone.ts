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

/** فاصله دو نقطه روی کره (متر) */
function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

/**
 * شعاع دایره پوشاننده محدوده حول نقطه نماینده (متر):
 * برای دایره همان radius_m و برای چندضلعی بیشترین فاصله رئوس از میانگین.
 * وقتی موجودیت فقط یک شعاع ذخیره می کند (مثل شعاع پیک انبار) از این استفاده کن.
 */
export function getShippingMapZoneRadiusMeters(zone: AdminProductShippingMapZone): number {
  if (zone.type === "circle") return zone.radius_m;
  const center = getShippingMapZoneCenter(zone);
  return zone.coordinates.reduce(
    (max, [lng, lat]) => Math.max(max, haversineMeters(center, { lat, lng })),
    0
  );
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
