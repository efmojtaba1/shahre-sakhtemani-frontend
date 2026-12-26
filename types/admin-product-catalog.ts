/** تنوع محصول در ویزارد ایجاد */
/** واحد نمایش وزن در فرم — مقدار ذخیره‌شده همیشه گرم است */
export type AdminWeightUnit = "g" | "kg" | "t";
/** واحد نمایش ابعاد در فرم — مقدار ذخیره‌شده همیشه سانتی‌متر است */
export type AdminLengthUnit = "cm" | "m";

export interface AdminProductVariantDraft {
  sku: string;
  price: number;
  /** قیمت خرید تنوع — بهای تمام‌شده؛ در ستون cost_price ذخیره می‌شود */
  cost_price?: number | null;
  /** قیمت اعتباری/نسیه این تنوع — فقط وقتی فروش اعتباری فعال باشد */
  credit_price?: number | null;
  /** قیمت عمده این تنوع — فقط وقتی نوع فروش «عمده» باشد */
  wholesale_price?: number | null;
  stock: number;
  /** نقطه سفارش — وقتی موجودی زیر این مقدار برود، محصول وارد لیست خرید می‌شود */
  reorder_point?: number;
  /** وزن تنوع به گرم — مبنای محاسبه هزینه ارسال */
  weight?: number;
  /** واحد نمایش وزن در فرم (فقط UI) — مقدار weight همیشه گرم می‌ماند */
  weight_unit?: AdminWeightUnit;
  /** ابعاد بسته به سانتی‌متر — مبنای وزن حجمی (طول×عرض×ارتفاع÷۶۰۰۰) */
  length_cm?: number | null;
  width_cm?: number | null;
  height_cm?: number | null;
  /** واحد نمایش ابعاد در فرم (فقط UI) — length_cm/width_cm/height_cm همیشه سانتی‌متر می‌مانند */
  length_unit?: AdminLengthUnit;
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
  /** شناسه روش‌های ارسال (shipping_methods.id) که ادمین/فروشنده برای این محصول مجاز کرده */
  shipping_method_ids?: number[];
  /** @deprecated کلید قدیمی به جدول مردهٔ admin_shipping_rules اشاره داشت — استفاده نکنید */
  shipping_rule_ids?: number[];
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
  /** متن جایگزین هر تصویر — آرایه‌ای موازی با image_urls */
  image_alts?: string[];
  main_image_index: number;
  /** attributeId → چند valueId */
  fixed_attribute_values: Record<number, number[]>;
  variants: AdminProductVariantDraft[];
  shipping: AdminProductShippingDraft;
}
