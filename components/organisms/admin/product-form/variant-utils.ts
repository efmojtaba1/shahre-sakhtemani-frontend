import type { AdminProductVariantDraft } from "@/types/admin-product-catalog";

export function newVariantRow(): AdminProductVariantDraft {
  return {
    sku: "",
    price: 0,
    cost_price: null,
    credit_price: null,
    wholesale_price: null,
    stock: 0,
    reorder_point: 0,
    weight: 0,
    weight_unit: "kg",
    length_cm: null,
    width_cm: null,
    height_cm: null,
    length_unit: "cm",
    attribute_values: {},
  };
}

export const VARIANT_ROW_CLASS =
  "admin-product-variant-row grid min-w-0 items-end gap-1 max-lg:flex max-lg:w-max max-lg:gap-2 max-lg:[&_label]:truncate max-lg:[&_label]:text-xs max-lg:[&_input]:px-2 max-lg:[&_input]:py-1.5 max-lg:[&_input]:text-xs max-lg:[&_button]:min-h-[34px] max-lg:[&_button]:px-2 max-lg:[&_button]:text-xs lg:[grid-template-columns:var(--variant-grid-template)] lg:gap-2 lg:[&_input]:py-1.5 lg:[&_button]:min-h-[34px]";

export const VARIANT_FIELD_CLASS = "min-w-0 w-full max-lg:w-32";
// موجودی/نقطه سفارش در موبایل فقط به اندازهٔ لیبل — لازم نیست هم‌عرض بقیه فیلدها باشد
export const VARIANT_NARROW_FIELD_CLASS = "min-w-0 w-full max-lg:w-24";

export const VARIANT_ATTR_FIELD_CLASS = "min-w-0 w-full max-lg:w-32";

/** لیبل فیلدهای ردیف تنوع در دسکتاپ هرگز دوخطی نمی‌شود — روی div پوشاننده
 *  می‌آید نه className خود Input (که به <input> داخلی اعمال می‌شود و به لیبل نمی‌رسد) */
export const VARIANT_LABEL_NOWRAP_CLASS = "lg:[&_label]:whitespace-nowrap";

export const VARIANT_TRASH_CELL_CLASS = "flex min-w-0 items-end justify-center";

export const VARIANT_NUMERIC_CENTER_CLASS =
  "field-text-center text-center placeholder:text-center";

export function isVariantRowComplete(
  row: AdminProductVariantDraft,
  attrs: { id: number }[]
): boolean {
  if (!row.sku.trim()) return false;
  if (row.price <= 0) return false;
  if (row.stock <= 0) return false;
  for (const attr of attrs) {
    if (row.attribute_values[attr.id] == null) return false;
  }
  return true;
}

export function getVariantFieldErrors(
  row: AdminProductVariantDraft,
  attrs: { id: number }[],
  msg: {
    select: string;
    sku: string;
    price: string;
    stock: string;
  }
) {
  const attrErrors: Record<number, string> = {};
  for (const attr of attrs) {
    if (row.attribute_values[attr.id] == null) {
      attrErrors[attr.id] = msg.select;
    }
  }
  return {
    attrErrors,
    sku: !row.sku.trim() ? msg.sku : undefined,
    price: row.price <= 0 ? msg.price : undefined,
    stock: row.stock <= 0 ? msg.stock : undefined,
    credit_price: undefined,
    wholesale_price: undefined,
  };
}

