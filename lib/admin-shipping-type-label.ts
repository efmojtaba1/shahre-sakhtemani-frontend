/** برچسب و راهنمای «نوع» روش ارسال — مشترک فهرست و فرم‌ها */
const TYPE_KEY: Record<string, string> = {
  courier: "Courier",
  post: "Post",
  truck: "Truck",
  freight: "Freight",
  in_person: "InPerson",
};

export function shippingTypeLabel(
  t: (key: string) => string,
  value: string | null | undefined,
  fallback?: string | null
): string {
  if (!value) return fallback ?? "—";
  const key = TYPE_KEY[value];
  return key ? t(`admin.shipping.type${key}`) : (fallback ?? value);
}

/**
 * آیا این نوع روش ارسال «سبک» است (پست/پیک/حضوری)؟
 *
 * همان نگاشت کلاس ارسال محصول در بک‌اند
 * (ProductShippingClass::Light → post, courier, in_person). در فرم تعرفه،
 * فیلدهای مخصوص حمل سنگین (هر تن، هزینهٔ بارگیری) برای این روش‌ها لازم نیستند.
 */
export function isLightShippingType(value: string | null | undefined): boolean {
  return value === "post" || value === "courier" || value === "in_person";
}

export function shippingTypeHint(
  t: (key: string) => string,
  value: string | null | undefined,
  fallback?: string | null
): string {
  if (!value) return fallback ?? "";
  const key = TYPE_KEY[value];
  return key ? t(`admin.shipping.typeHint${key}`) : (fallback ?? "");
}
