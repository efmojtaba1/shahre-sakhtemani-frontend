/** تب فهرست روش‌ها/مسیرهای ارسال */
export type ShippingListTab = "methods" | "routes";

/**
 * آدرس بازگشت فرم‌های ارسال.
 *
 * اگر از فرم محصول آمده باشیم (`returnTo`)، همان آدرس برمی‌گردد؛ وگرنه فهرست
 * روش‌ها/مسیرها با همان تب فعال. تب در آدرس می‌ماند تا کاربر بعد از ثبت، همان
 * فهرستی را ببیند که از آن آمده است.
 */
export function shippingFormBackHref(tab: ShippingListTab, returnTo: string | null): string {
  if (returnTo) return returnTo;
  return `/admin/shipping-routes?tab=${tab}`;
}
