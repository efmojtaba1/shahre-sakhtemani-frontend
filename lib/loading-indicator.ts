/**
 * رنگ یکسان همهٔ لودینگ‌های اسپینری پروژه.
 *
 * سفارش کاربر: لودینگ‌ها همه «زرد کهربایی» و هم‌رنگ باشند. تا پیش از این،
 * لودینگ پنل ادمین کهربایی بود ولی لودینگ‌های سایت/ورود/دسترسی با رنگ برند
 * (بنفش `#5a57d6`) و آپلودر با سبزآبی نمایش داده می‌شدند.
 *
 * در تم تیره amber-300 (`#fcd34d`) و در تم روشن amber-600 (`#d97706`) تا روی
 * هر دو بستر خوانا بماند — همان جفتی که در `AdminLoadingState` استفاده می‌شد.
 */
export const LOADER_AMBER_DARK = "#fcd34d";
export const LOADER_AMBER_LIGHT = "#d97706";

/** تم فعلی تیره است؟ (فقط سمت کلاینت معنا دارد) */
export function isDarkTheme(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark")
  );
}

/** رنگ کهربایی مناسب تم فعلی — برای کتابخانه‌های لودینگ که color می‌گیرند */
export function loaderColor(): string {
  return isDarkTheme() ? LOADER_AMBER_DARK : LOADER_AMBER_LIGHT;
}

/**
 * کلاس اسپینر حلقه‌ای کهربایی (loaderهای border-based).
 * ضخامت/اندازه و `rounded-full` را خودِ محل مصرف تعیین می‌کند.
 */
export const LOADER_RING_CLASS =
  "animate-spin rounded-full border-amber-600 border-t-transparent dark:border-amber-300";
