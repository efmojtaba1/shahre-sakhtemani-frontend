import { api } from "./client";

/**
 * Shop/catalog endpoints — MATCHES routes/api.php:
 *   GET /shop/products            (?search=&category=&sort=&page=...)
 *   GET /shop/products/{identifier}  (slug or id)
 *   GET /shop/categories/tree
 *   GET /shop/posts               (وبلاگ)
 *   GET /shop/posts/{post}
 *   GET /shop/locations/provinces
 *   GET /settings
 */

export interface Product {
  id: number;
  slug?: string;
  title: string;
  brand?: { id: number; name: string } | null;
  category?: { id: number; name: string; slug?: string } | null;
  price: number | string;
  final_price?: number | string;
  discount_percent?: number;
  rating?: number;
  in_stock?: boolean;
  stock?: number;
  image?: string | null;
  main_image?: string | null;
  /** متن جایگزین تصویر اصلی — از فرم ادمین (media.alt) */
  main_image_alt?: string | null;
  gallery?: { url: string }[] | string[];
  description?: string;
  specs?: Record<string, string> | { key: string; value: string }[];
  min_order?: number;
  unit?: string;
  /**
   * شناسهٔ تنوعی که قیمت کارت از آن می‌آید — کلید خرید در سبد/چک‌اوت.
   * بک‌اند آن را در ProductResource می‌دهد؛ اگر محصول تنوع فعال نداشته باشد null است.
   */
  default_variation_id?: number | null;
  /** لیست تنوع‌ها (در صفحهٔ محصول) */
  variations?: { id: number; is_active?: boolean; price?: number | string; final_price?: number | string }[];
  [key: string]: unknown;
}

export interface Paginated<T> {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    total?: number;
    per_page?: number;
  };
  links?: unknown;
}

export const num = (v: number | string | undefined | null): number =>
  typeof v === "number" ? v : Number(String(v ?? "0").replace(/[,،]/g, "")) || 0;

export const productsApi = {
  list: (params: Record<string, string | number | undefined> = {}) =>
    api.get<Paginated<Product>>("/shop/products", { params }).then((r) => r.data),

  single: (identifier: string | number) =>
    api.get<{ data: Product } | Product>(`/shop/products/${identifier}`).then((r) => r.data),

  categoryTree: () =>
    api.get("/shop/categories/tree").then((r) => r.data),

  posts: (params: Record<string, string | number> = {}) =>
    api.get<Paginated<BlogPost>>("/shop/posts", { params }).then((r) => r.data),

  post: (id: number | string) =>
    api.get(`/shop/posts/${id}`).then((r) => r.data),

  provinces: () =>
    api.get("/shop/locations/provinces").then((r) => r.data),

  settings: () => api.get("/shop/settings").then((r) => r.data),
};

export interface BlogPostGalleryItem {
  id: number;
  url: string;
  alt: string | null;
}

export interface BlogPostLinkedProduct {
  id: number;
  name: string;
  slug: string | null;
  image_url: string | null;
}

export interface BlogPost {
  id: number;
  title: string;
  slug?: string;
  excerpt?: string;
  image?: string | null;
  created_at?: string;
  /* فیلدهای PostResource بک‌اند */
  image_url?: string | null;
  content?: string | null;
  created_at_jalali?: string | null;
  gallery?: BlogPostGalleryItem[];
  products?: BlogPostLinkedProduct[];
  /* فیلد نمایشی سمت FE */
  date?: string;
}
