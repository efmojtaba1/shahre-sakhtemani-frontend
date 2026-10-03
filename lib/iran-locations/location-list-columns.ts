export type LocationCoordColumnKey = "lon" | "lat";

export type LocationCoordRow = Partial<
  Record<LocationCoordColumnKey, string | number | null | undefined>
>;

function hasValue(v: unknown): boolean {
  if (v == null || v === "") return false;
  return String(v).trim().length > 0;
}

/** ترتیب نمایش: طول جغرافیایی، سپس عرض */
export function getVisibleCoordColumns(
  rows: LocationCoordRow[]
): LocationCoordColumnKey[] {
  const keys: LocationCoordColumnKey[] = [];
  if (rows.some((r) => hasValue(r.lon))) keys.push("lon");
  if (rows.some((r) => hasValue(r.lat))) keys.push("lat");
  return keys;
}

/** جدول فشرده — عرض ستون‌ها ثابت تا روی هم نیفتند */
export const LOCATIONS_TABLE_CLASS =
  "admin-locations-table w-full min-w-0 table-fixed";

export const LOCATION_TABLE_NAME_COL_CLASS = "admin-location-name-col";
export const LOCATION_TABLE_EN_NAME_COL_CLASS = "admin-location-en-name-col";

const TRUNCATE = "max-w-0 overflow-hidden truncate whitespace-nowrap";

/** موبایل — کوتاه‌سازی نام؛ دسکتاپ جدا */
const MOBILE_NAME_TRUNCATE =
  "max-lg:max-w-0 max-lg:overflow-hidden max-lg:truncate max-lg:whitespace-nowrap";

/** دسکتاپ — نام فارسی/انگلیسی کامل در یک خط */
const DESKTOP_NAME_COLUMN_CLASS = "lg:max-w-none lg:whitespace-nowrap";

/** دسکتاپ — متن داخل سلول نام */
export const LOCATION_DESKTOP_NAME_TEXT_CLASS =
  "max-lg:truncate max-lg:min-w-0 lg:inline-block lg:w-auto lg:max-w-full lg:whitespace-nowrap";

/** موبایل — مخفی کردن ستون بدون بیرون‌زدگی از جدول */
export const LOCATION_MOBILE_HIDDEN_COLUMN_CLASS =
  "max-lg:w-0 max-lg:max-w-0 max-lg:min-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]";

/** دسکتاپ — مخفی کردن ستون (مثلاً کد تلفن استان‌ها) */
export const LOCATION_DESKTOP_HIDDEN_COLUMN_CLASS =
  "lg:w-0 lg:max-w-0 lg:min-w-0 lg:p-0 lg:overflow-hidden lg:border-0 lg:leading-[0] lg:text-[0px]";

/** عرض کافی برای عنوان «عملیات» و دکمه ویرایش وسط ستون */
export const LOCATION_TABLE_ACTIONS_CELL_CLASS =
  "w-[5.75rem] min-w-[5.75rem] max-w-[5.75rem] shrink-0 whitespace-nowrap px-2 text-center";

export function locationTableColumnClass(
  key: "name" | "en_name" | "lon" | "lat" | "phone" | "actions",
  visible: {
    lon: boolean;
    lat: boolean;
    /** دسکتاپ — در توزیع عرض ستون‌ها */
    phone: boolean;
    /** موبایل — نمایش کد تلفن (جدول استان‌ها) */
    mobilePhone?: boolean;
    /** موبایل — نمایش نام انگلیسی (جدول شهرها) */
    mobileEnName?: boolean;
  }
): string {
  const mobileEnName = visible.mobileEnName ?? false;
  const mobilePhone = visible.mobilePhone ?? visible.phone;
  if (key === "actions") return LOCATION_TABLE_ACTIONS_CELL_CLASS;

  let namePct = 48;
  let enPct = 30;
  let lonPct = 0;
  let latPct = 0;
  let phonePct = 0;

  if (visible.lon) lonPct = 6;
  if (visible.lat) latPct = 6;
  if (visible.phone) phonePct = 9;

  const coordCount = (visible.lon ? 1 : 0) + (visible.lat ? 1 : 0);
  if (coordCount === 0) {
    namePct += 8;
    enPct += 6;
  } else if (coordCount === 1) {
    namePct += 4;
    enPct += 3;
  }

  const map: Record<string, number> = {
    name: namePct,
    en_name: enPct,
    lon: lonPct,
    lat: latPct,
    phone: phonePct,
  };

  if (key === "en_name") {
    const pct = map.en_name;
    const desktop = `w-[${pct}%] max-lg:min-w-0 ${LOCATION_TABLE_EN_NAME_COL_CLASS} ${MOBILE_NAME_TRUNCATE} ${DESKTOP_NAME_COLUMN_CLASS}`;
    if (mobileEnName) {
      return `${desktop} max-lg:w-[34%] max-lg:min-w-0 max-lg:px-1 max-lg:text-xs`;
    }
    return `${desktop} ${LOCATION_MOBILE_HIDDEN_COLUMN_CLASS}`;
  }

  if (key === "lon" || key === "lat") {
    const pct = map[key];
    const desktop = pct ? `w-[${pct}%] min-w-0 ${TRUNCATE}` : TRUNCATE;
    return `${desktop} ${LOCATION_MOBILE_HIDDEN_COLUMN_CLASS}`;
  }

  if (key === "name") {
    const pct = map.name;
    let mobileWidth = mobilePhone
      ? "max-lg:w-[58%] max-lg:min-w-0"
      : "max-lg:w-[calc(100%-5.75rem)] max-lg:min-w-0";
    if (mobileEnName) {
      mobileWidth = "max-lg:w-[38%] max-lg:min-w-0 max-lg:px-1 max-lg:text-xs";
    }
    return `w-[${pct}%] max-lg:min-w-0 ${LOCATION_TABLE_NAME_COL_CLASS} ${MOBILE_NAME_TRUNCATE} ${DESKTOP_NAME_COLUMN_CLASS} ${mobileWidth}`;
  }

  if (key === "phone") {
    if (!visible.phone && mobilePhone) {
      return `min-w-0 ${TRUNCATE} max-lg:w-[30%] max-lg:min-w-0 max-lg:px-1 ${LOCATION_DESKTOP_HIDDEN_COLUMN_CLASS}`;
    }
    return `w-[${map.phone}%] min-w-0 ${TRUNCATE} max-lg:w-[30%] max-lg:min-w-0 max-lg:px-1`;
  }

  const pct = map[key];
  if (!pct) return TRUNCATE;
  return `w-[${pct}%] min-w-0 ${TRUNCATE}`;
}

export function formatOptionalCell(
  value: string | number | null | undefined
): string {
  if (!hasValue(value)) return "—";
  return String(value);
}

export function hasPhoneCode(
  rows: Array<{ phone_code?: string | number | null }>
): boolean {
  return rows.some((r) => r.phone_code != null && r.phone_code !== undefined);
}
