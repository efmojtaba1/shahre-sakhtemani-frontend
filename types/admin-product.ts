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
  category_id: number;
  supplier_id: number;
}

/** پاسخ GET محصول — شامل متادیتای ویزارد در حالت mock */
export interface AdminProductDetail extends AdminProductRow {
  catalog_extra?: Omit<AdminProductCatalogExtra, "product_id"> | null;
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
