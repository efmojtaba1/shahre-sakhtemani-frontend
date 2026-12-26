import type {
  AdminProductShippingMapZone,
  AdminProductVariantDraft,
} from "@/types/admin-product-catalog";

/**
 * ساخت payload کاتالوگ محصول از state فرم.
 *
 * از AdminProductForm جدا شد تا قواعد پولی/داده‌ای مستقل تست شوند:
 * - قیمت/موجودی اصلی از اولین تنوع می‌آید و NaN به صفر تبدیل می‌شود
 * - قیمت اعتباری تنوع فقط وقتی فروش اعتباری فعال است و مقدارش مثبت است
 * - قیمت عمده تنوع فقط در نوع فروش عمده و وقتی مقدارش مثبت است
 * - پله‌های عمده فقط در نوع فروش عمده ارسال می‌شوند
 * - محدوده نقشه فقط وقتی scope برابر map است
 */
export interface CatalogPayloadInput {
  name: string;
  description: string;
  categoryId: number | null;
  variants: AdminProductVariantDraft[];
  saleType: "retail" | "wholesale";
  steps: number[];
  creditSale: boolean;
  shippingClass: "" | "light" | "heavy" | "bulky" | "pickup_only";
  shippingRuleIds: number[];
  packagingIds: number[];
  shippingScope: "iran_all" | "map";
  shippingMapZone: AdminProductShippingMapZone | null;
  fixedValues: Record<number, number[]>;
  image_urls: string[];
  image_alts: string[];
  mainIdx: number;
}

export function buildCatalogPayload({
  name,
  description,
  categoryId,
  variants,
  saleType,
  steps,
  creditSale,
  shippingClass,
  shippingRuleIds,
  packagingIds,
  shippingScope,
  shippingMapZone,
  fixedValues,
  image_urls,
  image_alts,
  mainIdx,
}: CatalogPayloadInput) {
  const primary = variants[0];
  const main_image = image_urls[mainIdx] ?? image_urls[0] ?? null;
  return {
    name: name.trim(),
    sku: primary?.sku.trim() ?? "",
    price: Number(primary?.price) || 0,
    stock: Number(primary?.stock) || 0,
    category_id: categoryId ?? undefined,
    type: saleType,
    wholesale_steps: saleType === "wholesale" ? steps : [],
    is_credit_sale: creditSale,
    credit_price: null, // قیمت اعتباری اکنون به ازای هر تنوع ذخیره می‌شود
    main_image,
    // کلاس ارسال در ستون products.shipping_class ذخیره می‌شود (top-level)
    shipping_class: shippingClass || null,
    catalog_extra: {
      name: name.trim(),
      description: description.trim(),
      category_id: categoryId!,
      image_urls,
      image_alts,
      main_image_index: mainIdx,
      fixed_attribute_values: fixedValues,
      variants: variants.map((v) => {
        // weight_unit و length_unit فقط واحد نمایش در فرم هستند و در payload نمی‌روند
        const row = { ...v };
        delete row.weight_unit;
        delete row.length_unit;
        return {
          ...row,
          cost_price:
            Number(v.cost_price ?? 0) > 0 ? Number(v.cost_price) : null,
          price: Number(v.price) || 0,
          credit_price:
            creditSale && Number(v.credit_price ?? 0) > 0
              ? Number(v.credit_price)
              : null,
          wholesale_price:
            saleType === "wholesale" && Number(v.wholesale_price ?? 0) > 0
              ? Number(v.wholesale_price)
              : null,
          stock: Number(v.stock) || 0,
        };
      }),
      shipping: {
        // شناسه shipping_methods — همان چیزی که ShippingService::quote اجرا می‌کند
        shipping_method_ids: shippingRuleIds,
        packaging_type: packagingIds,
        scope: shippingScope,
        map_zone:
          shippingScope === "map" ? shippingMapZone : null,
      },
    },
  };
}
