import type { TranslationFields } from "./models";

/** فیلدهای فیلتر پیشرفته در لیست فروشگاه */
export interface ProductListFacets {
  brand?: string;
  karat?: string;
  type?: string;
  weight?: string;
}

/** آیتم لیست محصولات فروشگاه */
export interface ProductListItem {
  id: number;
  slug: string;
  name: string;
  price: number;
  compare_at_price: number | null;
  main_image: string;
  discount_percent: number | null;
  average_rating: number;
  reviews_count?: number;
  supplier_name?: string;
  translations?: TranslationFields[];
  stock?: number;
  fast_shipping?: boolean;
  free_shipping?: boolean;
  facets?: ProductListFacets;
}
