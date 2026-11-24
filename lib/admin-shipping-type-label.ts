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

export function shippingTypeHint(
  t: (key: string) => string,
  value: string | null | undefined,
  fallback?: string | null
): string {
  if (!value) return fallback ?? "";
  const key = TYPE_KEY[value];
  return key ? t(`admin.shipping.typeHint${key}`) : (fallback ?? "");
}
