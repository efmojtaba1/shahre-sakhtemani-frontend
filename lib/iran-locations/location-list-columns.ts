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
  "max-lg:truncate max-lg:min-w-0 lg:inline-block lg:w-auto lg:max-w-none lg:whitespace-nowrap";

/** موبایل — مخفی کردن ستون بدون بیرون‌زدگی از جدول */
export const LOCATION_MOBILE_HIDDEN_COLUMN_CLASS =
  "max-lg:w-0 max-lg:max-w-0 max-lg:min-w-0 max-lg:p-0 max-lg:overflow-hidden max-lg:border-0 max-lg:leading-[0] max-lg:text-[0px]";

/** دسکتاپ — مخفی کردن ستون (مثلاً کد تلفن استان‌ها) */
export const LOCATION_DESKTOP_HIDDEN_COLUMN_CLASS =
  "lg:w-0 lg:max-w-0 lg:min-w-0 lg:p-0 lg:overflow-hidden lg:border-0 lg:leading-[0] lg:text-[0px]";

/**
 * ستون عملیات — دسکتاپ ۱۰rem تا دکمه‌های ویرایش/حذف در یک ردیف بمانند (عرض دکمه‌ها + gap ≈ ۱۳۱px).
 * (کلاس‌ها استاتیک‌اند چون Tailwind کلاس ساخته‌شده در زمان اجرا را کامپایل نمی‌کند.)
 */
export const LOCATION_TABLE_ACTIONS_CELL_CLASS =
  "w-[7rem] shrink-0 whitespace-nowrap px-2 text-center lg:w-[10rem] lg:min-w-[10rem] lg:max-w-[10rem] lg:text-end";

/**
 * عرض ستون نام/نام انگلیسی بر اساس تعداد ستون‌های مختصات دیده‌شده.
 * عمداً رشته‌های کامل و استاتیک‌اند؛ الگوی قبلی `w-[${pct}%]` در Tailwind
 * کامپایل نمی‌شد و عرض ستون‌ها در مرورگر هیچ وقت اعمال نمی‌شد.
 */
const NAME_WIDTH_CLASS: Record<0 | 1 | 2, string> = {
  0: "lg:w-[51%]",
  1: "lg:w-[42%]",
  2: "lg:w-[30%]",
};

const EN_NAME_WIDTH_CLASS: Record<0 | 1 | 2, string> = {
  0: "lg:w-[25%]",
  1: "lg:w-[18%]",
  2: "lg:w-[15%]",
};

/**
 * مختصات — فقط دسکتاپ. عرض ثابت ۶.۵rem تا مقدار کامل (تا ۱۱ کاراکتر مثل
 * 51.38900000) و تیتر دوخطی «طول/عرض جغرافیایی» جا شود.
 */
const COORD_WIDTH_CLASS = "lg:w-[7rem] lg:px-1";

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

  const coordCount = ((visible.lon ? 1 : 0) + (visible.lat ? 1 : 0)) as
    | 0
    | 1
    | 2;

  if (key === "en_name") {
    const desktop = `${EN_NAME_WIDTH_CLASS[coordCount]} max-lg:min-w-0 lg:pe-3 ${LOCATION_TABLE_EN_NAME_COL_CLASS} ${MOBILE_NAME_TRUNCATE} ${DESKTOP_NAME_COLUMN_CLASS}`;
    if (mobileEnName) {
      return `${desktop} max-lg:w-[26%] max-lg:min-w-0 max-lg:px-1 max-lg:text-xs`;
    }
    return `${desktop} ${LOCATION_MOBILE_HIDDEN_COLUMN_CLASS}`;
  }

  if (key === "lon" || key === "lat") {
    const coordVisible = key === "lon" ? visible.lon : visible.lat;
    const desktop = coordVisible
      ? `${COORD_WIDTH_CLASS} min-w-0 overflow-hidden truncate whitespace-nowrap`
      : TRUNCATE;
    return `${desktop} ${LOCATION_MOBILE_HIDDEN_COLUMN_CLASS}`;
  }

  if (key === "name") {
    let mobileWidth = mobilePhone
      ? "max-lg:w-[47%] max-lg:min-w-0"
      : "max-lg:w-[calc(100%_-_7rem)] max-lg:min-w-0";
    if (mobileEnName) {
      mobileWidth = "max-lg:w-[40%] max-lg:min-w-0 max-lg:px-1 max-lg:text-xs";
    }
    return `${NAME_WIDTH_CLASS[coordCount]} max-lg:min-w-0 ${LOCATION_TABLE_NAME_COL_CLASS} ${MOBILE_NAME_TRUNCATE} ${DESKTOP_NAME_COLUMN_CLASS} ${mobileWidth}`;
  }

  if (key === "phone") {
    if (!visible.phone && mobilePhone) {
      return `min-w-0 ${TRUNCATE} max-lg:w-[21%] max-lg:min-w-0 max-lg:px-1 ${LOCATION_DESKTOP_HIDDEN_COLUMN_CLASS}`;
    }
    return `lg:w-[9%] min-w-0 overflow-hidden truncate whitespace-nowrap max-lg:w-[21%] max-lg:min-w-0 max-lg:px-1`;
  }

  return TRUNCATE;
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
