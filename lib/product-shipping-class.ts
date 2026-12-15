/**
 * سازگاری «کلاس ارسال» محصول با «نوع» روش ارسال.
 *
 * آینهٔ `ProductShippingClass::allowsMethodType()` در بک‌اند است؛ اگر یکی
 * تغییر کرد، دیگری هم باید عوض شود. ملاک، نوع روش ارسال است نه کد آن.
 */
export type ProductShippingClassValue =
  | ""
  | "light"
  | "heavy"
  | "bulky"
  | "pickup_only";

const ALLOWED_METHOD_TYPES: Record<
  Exclude<ProductShippingClassValue, "">,
  readonly string[]
> = {
  light: ["post", "courier", "in_person"],
  heavy: ["truck", "freight", "in_person"],
  bulky: ["freight", "in_person"],
  pickup_only: ["in_person"],
};

export function shippingClassAllowsMethodType(
  shippingClass: ProductShippingClassValue | string | null | undefined,
  methodType: string | null | undefined
): boolean {
  // بدون کلاس یا بدون نوع روش، محدودیتی اعمال نمی‌شود
  if (!shippingClass || !methodType) return true;
  const allowed = ALLOWED_METHOD_TYPES[shippingClass as keyof typeof ALLOWED_METHOD_TYPES];
  return allowed ? allowed.includes(methodType) : true;
}
