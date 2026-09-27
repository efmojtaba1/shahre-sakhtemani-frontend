/** تنوع محصول در ویزارد ایجاد */
export interface AdminProductVariantDraft {
  sku: string;
  price: number;
  stock: number;
  /** attributeId → valueId */
  attribute_values: Record<number, number>;
}

/** محدوده ارسال روی نقشه (مختصات [longitude, latitude]) */
export type AdminProductShippingMapZone =
  | {
      type: "polygon";
      coordinates: [number, number][];
    }
  | {
      type: "circle";
      center: [number, number];
      radius_m: number;
    };

/** ارسال و بسته‌بندی */
export interface AdminProductShippingDraft {
  method: string;
  shipping_rule_ids: number[];
  fee_basis: "per_unit" | "per_kg";
  fee_amount: number;
  packaging_type: string;
  scope: "iran_all" | "map";
  map_zone?: AdminProductShippingMapZone | null;
}

/** متادیتای کامل ویزارد (حافظه / توسعه بعدی DB) */
export interface AdminProductCatalogExtra {
  product_id: number;
  name: string;
  description?: string;
  category_id: number;
  image_urls: string[];
  main_image_index: number;
  /** attributeId → چند valueId */
  fixed_attribute_values: Record<number, number[]>;
  variants: AdminProductVariantDraft[];
  shipping: AdminProductShippingDraft;
}
