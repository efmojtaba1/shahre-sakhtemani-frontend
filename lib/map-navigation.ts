/**
 * لینک‌های مسیریابی اپلیکیشن‌های نقشه (بلد / نشان / گوگل‌مپ).
 *
 * اندروید: intent:// با package مشخص → اگر اپ نصب باشد باز می‌شود و اگر نباشد
 * مرورگر به S.browser_fallback_url (صفحه نصب در فروشگاه) می‌رود.
 * iOS: scheme اختصاصی اپ (اگر پشتیبانی شود) و در غیر این صورت لینک وب.
 */

export type MapProvider = "balad" | "neshan" | "google";
export type MapPlatform = "android" | "ios" | "other";

export interface MapPoint {
  lat: number;
  lng: number;
}

export interface ProviderNavigation {
  /** لینکی که روی کلیک باز می‌شود (intent اندروید / scheme آی‌اواس / لینک وب) */
  appUrl: string;
  /** لینک وبِ همان مقصد (دسکتاپ یا fallback) */
  webUrl: string;
  /** آدرس صفحه نصب اپ */
  storeUrl: string;
}

export const NESHAN_PACKAGE = "org.rajman.neshan.traffic.tehran.navigator";
export const BALAD_PACKAGE = "ir.balad";
export const GOOGLE_MAPS_PACKAGE = "com.google.android.apps.maps";

/** مقصد صفحه‌های نصب (/go/[app]) */
export const INSTALL_TARGETS: Record<
  string,
  { packageName: string; webStore: string }
> = {
  balad: { packageName: BALAD_PACKAGE, webStore: "https://myket.ir/app/ir.balad" },
  neshan: {
    packageName: NESHAN_PACKAGE,
    webStore: `https://myket.ir/app/${NESHAN_PACKAGE}`,
  },
  google: {
    packageName: GOOGLE_MAPS_PACKAGE,
    webStore:
      "https://play.google.com/store/apps/details?id=com.google.android.apps.maps",
  },
};

interface ProviderConfig {
  label: string;
  icon: string;
  packageName: string;
  /** لینکی که اپ اندرویدی آن را می‌فهمد */
  appUrl: (point: MapPoint) => string;
  /** scheme اختصاصی iOS */
  iosUrl: (point: MapPoint) => string;
  /** مسیر داخلی صفحه نصب */
  storePath: string;
}

export function googleMapsDirectionsUrl(point: MapPoint): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`;
}

/** نشان لینک‌های خودش را روی nshn.ir می‌شناسد (اندروید و وب) */
export function neshanPointUrl(point: MapPoint): string {
  return `https://nshn.ir/?lat=${point.lat}&lng=${point.lng}`;
}

const PROVIDERS: Record<MapProvider, ProviderConfig> = {
  balad: {
    label: "مسیریابی با بلد",
    icon: "/images/footer/balad.webp",
    packageName: BALAD_PACKAGE,
    // اپ بلد لینک‌های گوگل‌مپ (host: maps.google.com) را هندل می‌کند
    appUrl: (point) =>
      `https://maps.google.com/maps?daddr=${point.lat},${point.lng}`,
    iosUrl: () => "balad://",
    storePath: "/go/balad",
  },
  neshan: {
    label: "مسیریابی با نشان",
    icon: "/images/footer/neshan.webp",
    packageName: NESHAN_PACKAGE,
    appUrl: neshanPointUrl,
    iosUrl: (point) =>
      `neshan://?destination=${point.lat},${point.lng}&vehicle=d`,
    storePath: "/go/neshan",
  },
  google: {
    label: "سفر با گوگل‌مپ",
    icon: "/images/footer/google_map.webp",
    packageName: GOOGLE_MAPS_PACKAGE,
    appUrl: googleMapsDirectionsUrl,
    iosUrl: googleMapsDirectionsUrl,
    storePath: "/go/google",
  },
};

export function providerLabel(provider: MapProvider): string {
  return PROVIDERS[provider].label;
}

export function providerIcon(provider: MapProvider): string {
  return PROVIDERS[provider].icon;
}

export const MAP_PROVIDERS: MapProvider[] = ["balad", "neshan", "google"];

export function detectMapPlatform(userAgent: string): MapPlatform {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "ios";
  return "other";
}

/**
 * intent:// اندروید — اپ نصب‌شده اولویت دارد، در غیر این صورت صفحه نصب.
 * فرمت: intent://<host><path>#Intent;scheme=...;package=...;S.browser_fallback_url=...;end
 */
export function buildAndroidIntentUrl(
  appUrl: string,
  packageName: string,
  fallbackUrl: string
): string {
  const parsed = new URL(appUrl);
  const scheme = parsed.protocol.replace(":", "");
  const path = `${parsed.host}${parsed.pathname}${parsed.search}`;
  return (
    `intent://${path}#Intent;scheme=${scheme};package=${packageName};` +
    `S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
  );
}

export function buildProviderNavigation(
  provider: MapProvider,
  point: MapPoint,
  platform: MapPlatform,
  siteOrigin = "https://www.shahrsakhtemani.ir"
): ProviderNavigation {
  const config = PROVIDERS[provider];
  const webUrl = config.appUrl(point);
  const storeUrl = new URL(config.storePath, siteOrigin).toString();

  if (platform === "android") {
    return {
      appUrl: buildAndroidIntentUrl(webUrl, config.packageName, storeUrl),
      webUrl,
      storeUrl,
    };
  }
  if (platform === "ios") {
    return { appUrl: config.iosUrl(point), webUrl, storeUrl };
  }
  return { appUrl: webUrl, webUrl, storeUrl };
}
