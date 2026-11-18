import type {
  AdminProductCatalogExtra,
  AdminProductShippingDraft,
  AdminProductVariantDraft,
} from "@/types/admin-product-catalog";

export interface AdminProductRow {
  id: number;
  name: string;
  sku: string;
  slug: string;
  price: number;
  stock: number;
  status: "active" | "pending" | "inactive" | "out_of_stock";
  main_image: string | null;
  category_id: number | null;
  supplier_id: number | null;
  /** بارکد محصول — از بک‌اند ProductResource می‌آید */
  barcode?: string | null;
  /** نام تامین‌کننده محصول (برای محصولات در انتظار تایید) */
  supplier_name?: string | null;
}

/** پاسخ GET محصول — شامل متادیتای ویزارد در حالت mock */
export interface AdminProductDetail extends AdminProductRow {
  catalog_extra?: Omit<AdminProductCatalogExtra, "product_id"> | null;
  /** پاسخ واقعی بک‌اند Laravel (ProductResource) */
  is_active?: boolean;
  type?: string;
  barcode?: string | null;
  wholesale_steps?: number[] | null;
  is_credit_sale?: boolean;
  credit_price?: number | null;
  description?: string | null;
  category?: { id: number; name: string } | null;
  brand?: { id: number; name: string } | null;
  variations?: Array<Record<string, unknown>>;
  price_summary?: {
    currency_toman?: { min_price?: number; min_price_formatted?: string };
    total_quantity?: number;
  } | null;
}

export interface AdminProductInput {
  name: string;
  sku: string;
  slug?: string;
  price: number;
  stock: number;
  is_active?: boolean;
  main_image?: string | null;
  category_id?: number;
  supplier_id?: number;
  /** دادهٔ ویزارد سه‌مرحله‌ای */
  catalog_extra?: Omit<AdminProductCatalogExtra, "product_id">;
}

export type {
  AdminProductCatalogExtra,
  AdminProductShippingDraft,
  AdminProductVariantDraft,
};

/** آیتم لیست خرید — تنوعی که موجودی‌اش زیر نقطه سفارش است */
export interface PurchaseListItem {
  id: number;
  product_id: number;
  sku: string;
  price: number;
  quantity: number;
  reorder_point: number;
  is_active: boolean;
  product: {
    id: number;
    name: string;
    slug: string;
    category?: { id: number; name: string } | null;
  } | null;
  attribute_values?: Array<{
    id: number;
    value: string;
    attribute?: { id: number; name: string } | null;
  }>;
}
