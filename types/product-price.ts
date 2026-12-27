/**
 * انواع ویرایش سریع قیمت و تاریخچه تغییر قیمت محصول
 * متناظر با ProductPriceController و ProductPriceHistoryService در بک‌اند
 */

export type PriceType =
  | "price"
  | "sale_price"
  | "wholesale_price"
  | "credit_price"
  | "cost_price";

export interface PriceEditorVariation {
  id: number;
  name: string | null;
  sku: string | null;
  quantity: number;
  price: number;
  sale_price: number | null;
  sale_price_starts_at: string | null;
  sale_price_ends_at: string | null;
  wholesale_price: number | null;
  credit_price: number | null;
  cost_price: number | null;
}

export interface PriceEditorProduct {
  id: number;
  name: string;
  barcode: string | null;
  type: string;
  is_credit_sale: boolean;
  /** فقط در پاسخ جزئیات محصول (`products/{id}/price-editor`) */
  main_image?: string | null;
  variations: PriceEditorVariation[];
}

/** یک نقطه روزانه؛ value=null یعنی آن سطح قیمت در آن روز پاک شده است */
export interface PriceHistoryPoint {
  date: string;
  value: number | null;
}

export interface PriceHistoryVariation {
  id: number;
  name: string | null;
  sku: string | null;
  current: Record<PriceType, number | null>;
  series: Partial<Record<PriceType, PriceHistoryPoint[]>>;
}

export interface PriceHistoryChange {
  id: number;
  variation_id: number;
  variation_name: string | null;
  variation_sku: string | null;
  price_type: PriceType;
  old_value: number | null;
  new_value: number | null;
  changed_by_name: string | null;
  source: string;
  created_at: string | null;
}

export interface ProductPriceHistory {
  product: { id: number; name: string; barcode: string | null };
  days: number;
  variations: PriceHistoryVariation[];
  changes: PriceHistoryChange[];
}
