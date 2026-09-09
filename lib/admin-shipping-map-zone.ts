import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";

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
  t: (key: string, vars?: Record<string, string | number>) => string
): string {
  if (zone.type === "circle") {
    return t("admin.catalog.mapZoneCircleSummary", {
      km: (zone.radius_m / 1000).toFixed(1),
    });
  }
  return t("admin.catalog.mapZonePolygonSummary", {
    count: String(zone.coordinates.length),
  });
}
