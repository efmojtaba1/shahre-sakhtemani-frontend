/** یک ردیف تنظیمات از API لاراول (SettingResource) */
export interface SettingRow {
  key: string;
  value?: unknown;
  current_value?: unknown;
  group?: string | null;
  type?: string | null;
}

/** تنظیمات گروه‌بندی‌شده: { contact: [ { key, value }, ... ], general: ... } */
export type GroupedSettings = Record<string, SettingRow[] | undefined>;

export interface StoreLocation {
  lat: number;
  lng: number;
}

/**
 * مرکز پیش‌فرض (رباط کریم) تا وقتی موقعیت فروشگاه در تنظیمات ثبت نشده باشد.
 * از سمت ادمین (تنظیمات → تماس و فروشگاه → نقشه) قابل تغییر است.
 */
export const DEFAULT_STORE_LOCATION: StoreLocation = { lat: 35.4843, lng: 51.0829 };

/** محدوده تقریبی ایران برای رد مختصات نامعتبر */
const IRAN_BOUNDS = { minLat: 24, maxLat: 40, minLng: 43, maxLng: 64 };

export const STORE_LATITUDE_KEY = "store_latitude";
export const STORE_LONGITUDE_KEY = "store_longitude";

/** تبدیل تنظیمات گروه‌بندی‌شده به نگاشت تخت کلید → مقدار */
export function flattenSettings(
  grouped: GroupedSettings | null | undefined
): Record<string, unknown> {
  const flat: Record<string, unknown> = {};
  if (!grouped) return flat;
  for (const rows of Object.values(grouped)) {
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (!row || typeof row.key !== "string") continue;
      flat[row.key] = row.current_value ?? row.value;
    }
  }
  return flat;
}

/** عدد مختصات از مقدار تنظیمات (رشته یا عدد) */
export function parseCoordinate(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim().replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function isValidIranLocation(lat: number, lng: number): boolean {
  return (
    lat >= IRAN_BOUNDS.minLat &&
    lat <= IRAN_BOUNDS.maxLat &&
    lng >= IRAN_BOUNDS.minLng &&
    lng <= IRAN_BOUNDS.maxLng
  );
}

/** موقعیت ثبت‌شده فروشگاه؛ اگر ثبت نشده یا نامعتبر باشد null */
export function readStoreLocationSetting(
  grouped: GroupedSettings | null | undefined
): StoreLocation | null {
  const flat = flattenSettings(grouped);
  const lat = parseCoordinate(flat[STORE_LATITUDE_KEY]);
  const lng = parseCoordinate(flat[STORE_LONGITUDE_KEY]);
  if (lat === null || lng === null) return null;
  if (!isValidIranLocation(lat, lng)) return null;
  return { lat, lng };
}

/** موقعیت فروشگاه با fallback به مرکز پیش‌فرض */
export function readStoreLocation(
  grouped: GroupedSettings | null | undefined
): StoreLocation {
  return readStoreLocationSetting(grouped) ?? DEFAULT_STORE_LOCATION;
}

export function formatCoordinate(value: number): string {
  return value.toFixed(6);
}

/** بدنه PATCH تنظیمات برای ذخیره موقعیت فروشگاه */
export function storeLocationSettingsPayload(location: StoreLocation): {
  settings: { key: string; value: string }[];
} {
  return {
    settings: [
      { key: STORE_LATITUDE_KEY, value: formatCoordinate(location.lat) },
      { key: STORE_LONGITUDE_KEY, value: formatCoordinate(location.lng) },
    ],
  };
}
