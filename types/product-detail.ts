import type { ProductReview, TranslationFields } from "./models";

/** گزینه ویژگی محصول (سایز، وزن، آسیاب) */
export interface ProductAttributeOption {
  id: number;
  value: string;
  label: string;
  price_adjustment?: number;
}

/** ویژگی قابل انتخاب */
export interface ProductAttribute {
  id: number;
  name: string;
  slug: "size" | "weight" | "grind" | string;
  options: ProductAttributeOption[];
}

/** یک ردیف مشخصات فنی محصول */
export interface ProductSpecification {
  label: string;
  value: string;
}

/** تصویر گالری */
export interface ProductImage {
  id: number;
  url: string;
  alt: string;
  is_main: boolean;
  sort_order: number;
}

/** جزئیات کامل صفحه سینگل */
export interface ProductDetail {
  id: number;
  slug: string;
  name: string;
  description: string;
  /** جدول مشخصات — برچسب و مقدار */
  specifications?: ProductSpecification[];
  sku: string;
  price: number;
  compare_at_price: number | null;
  stock: number;
  supplier_name: string;
  main_image: string;
  images: ProductImage[];
  attributes: ProductAttribute[];
  average_rating: number;
  reviews_count: number;
  reviews: ProductReview[];
  flash_sale_ends_at: string | null;
  discount_percent: number | null;
  translations?: TranslationFields[];
}

/** انتخاب‌های کاربر روی صفحه محصول */
export interface ProductSelection {
  imageId: number;
  attributes: Record<string, number>;
  quantity: number;
}
