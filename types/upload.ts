import type { ImageCategory, OutputImageFormat } from "@/config/upload";

/** حالت تغییر اندازه تصویر */
export type ImageResizeMode = "auto" | "custom" | "percent";

/** پاسخ موفق آپلود */
export interface ImageUploadSuccess {
  success: true;
  url: string;
  path: string;
  filename: string;
  category: ImageCategory;
  width: number;
  height: number;
  size: number;
  format: OutputImageFormat;
  /** backend ذخیره‌سازی — برای عیب‌یابی در Network */
  storage?: "vercel-blob" | "local-fs";
}

/** پاسخ ناموفق آپلود */
export interface ImageUploadFailure {
  success: false;
  error: string;
  code?: string;
}

export type ImageUploadResponse = ImageUploadSuccess | ImageUploadFailure;

/** پاسخ حذف تصویر ذخیره‌شده */
export type ImageDeleteResponse =
  | { success: true }
  | { success: false; error: string; code?: string };

/** Props کامپوننت آپلود */
export interface ImageUploaderProps {
  /** دسته ذخیره‌سازی، مثلاً products یا suppliers */
  category: ImageCategory;
  /** برچسب نمایشی */
  label?: string;
  /** فرمت پیش‌فرض خروجی */
  defaultFormat?: OutputImageFormat;
  /** پس از آپلود موفق */
  onUploaded?: (result: ImageUploadSuccess) => void;
  /** کلاس‌های ظرف بیرونی */
  className?: string;
  /** نمایش تنظیمات پیشرفته resize */
  showAdvancedOptions?: boolean;
  /** خطای اعتبارسنجی فرم — داخل ناحیه آپلود نمایش داده می‌شود */
  validationError?: string;
}
