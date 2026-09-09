/** کلید وب نقشه — از API ادمین به کلاینت داده می‌شود؛ ترجیحاً بدون پیشوند عمومی */
export function getNeshanWebMapKey(): string | null {
  const key =
    process.env.NESHAN_WEB_KEY?.trim() ||
    process.env.NEXT_PUBLIC_NESHAN_WEB_KEY?.trim() ||
    "";
  return key || null;
}

export function getNeshanRouteOrigin(): { lat: number; lng: number } {
  const lat = Number(process.env.NESHAN_SHIPPING_ROUTE_ORIGIN_LAT);
  const lng = Number(process.env.NESHAN_SHIPPING_ROUTE_ORIGIN_LNG);
  return {
    lat: Number.isFinite(lat) ? lat : 35.6892,
    lng: Number.isFinite(lng) ? lng : 51.389,
  };
}
