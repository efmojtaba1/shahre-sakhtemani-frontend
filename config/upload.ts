/**
 * تنظیمات آپلود و بهینه‌سازی تصویر
 */

/** دسته‌های مجاز ذخیره‌سازی در public/images/{category}/ */
export const IMAGE_CATEGORIES = [
  "products",
  "suppliers",
  "banners",
  "blogs",
  "documents",
  "avatars",
  "categories",
] as const;

export type ImageCategory = (typeof IMAGE_CATEGORIES)[number];

/** حداکثر حجم فایل (۱۰ مگابایت) */
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

/** MIMEهای مجاز */
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

/** فرمت‌های خروجی پشتیبانی‌شده */
export const OUTPUT_IMAGE_FORMATS = ["webp", "avif"] as const;

export type OutputImageFormat = (typeof OUTPUT_IMAGE_FORMATS)[number];

/** عرض پیش‌فرض در حالت auto */
export const DEFAULT_AUTO_MAX_WIDTH = 1200;
