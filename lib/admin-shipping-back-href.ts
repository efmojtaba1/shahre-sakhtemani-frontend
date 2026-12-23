/** تب فهرست روش‌ها/تعرفه‌های ارسال */
export type ShippingListTab = "methods" | "tariffs" | "origins";

/**
 * آدرس بازگشت فرم‌های ارسال.
 *
 * اگر از فرم محصول آمده باشیم (`returnTo`)، همان آدرس برمی‌گردد؛ وگرنه فهرست
 * روش‌ها/تعرفه‌های مسافتی با همان تب فعال.
 */
export function shippingFormBackHref(tab: ShippingListTab, returnTo: string | null): string {
  if (returnTo) return returnTo;
  return `/admin/shipping-routes?tab=${tab}`;
}
