import type { ProductAttribute } from "@/types/product-detail";

const DEFAULT_WEIGHT_ATTRIBUTE: ProductAttribute = {
  id: 9001,
  name: "وزن",
  slug: "weight",
  options: [
    { id: 9011, value: "250g", label: "۲۵۰ گرم" },
    { id: 9012, value: "500g", label: "۵۰۰ گرم", price_adjustment: 140000 },
    { id: 9013, value: "1kg", label: "۱ کیلوگرم", price_adjustment: 320000 },
  ],
};

const DEFAULT_GRIND_ATTRIBUTE: ProductAttribute = {
  id: 9002,
  name: "نوع آسیاب",
  slug: "grind",
  options: [
    { id: 9021, value: "bean", label: "دانه کامل" },
    { id: 9022, value: "espresso", label: "آسیاب اسپرسو" },
    { id: 9023, value: "filter", label: "آسیاب فیلتر" },
    { id: 9024, value: "turkish", label: "آسیاب ترک" },
  ],
};

/** وزن و نوع آسیاب — فقط وقتی محصول ویژگی کاتالوگ ندارد (mock قدیمی) */
export function mergeDefaultCoffeeAttributes(
  attributes: ProductAttribute[] = []
): ProductAttribute[] {
  if (attributes.length > 0) return attributes;

  const bySlug = new Map(attributes.map((a) => [a.slug, a]));
  const weight = bySlug.get("weight") ?? DEFAULT_WEIGHT_ATTRIBUTE;
  const grind = bySlug.get("grind") ?? DEFAULT_GRIND_ATTRIBUTE;
  const rest = attributes.filter(
    (a) => a.slug !== "weight" && a.slug !== "grind"
  );
  return [weight, grind, ...rest];
}
