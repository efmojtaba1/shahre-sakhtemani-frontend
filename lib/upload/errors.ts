/**
 * پیام‌های خطای فارسی آپلود تصویر
 */

export const UPLOAD_ERROR_MESSAGES = {
  NO_FILE: "فایلی انتخاب نشده است.",
  FILE_TOO_LARGE: "حجم فایل بیش از ۱۰ مگابایت است.",
  INVALID_TYPE: "فرمت فایل مجاز نیست. فقط تصاویر PNG، JPG، WEBP، AVIF و GIF پذیرفته می‌شوند.",
  INVALID_CATEGORY: "دسته ذخیره‌سازی نامعتبر است.",
  INVALID_FORMAT: "فرمت خروجی باید webp یا avif باشد.",
  PROCESS_FAILED: "پردازش تصویر با خطا مواجه شد. لطفاً فایل دیگری امتحان کنید.",
  SERVER_ERROR: "خطای داخلی سرور. لطفاً بعداً تلاش کنید.",
  NETWORK_ERROR: "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.",
  INVALID_PATH: "مسیر تصویر برای حذف نامعتبر است.",
  DELETE_FAILED: "حذف فایل تصویر از سرور انجام نشد.",
  BLOB_NOT_CONFIGURED:
    "ذخیره‌سازی تصویر روی Vercel پیکربندی نشده. در داشبورد Vercel از Storage → Blob → Connect to Project استفاده کنید و BLOB_READ_WRITE_TOKEN را برای Production و Preview تنظیم کنید، سپس Redeploy بزنید.",
} as const;

export type UploadErrorCode = keyof typeof UPLOAD_ERROR_MESSAGES;

/**
 * ساخت پاسخ خطا با کد مشخص
 */
export function uploadError(
  code: UploadErrorCode,
  status = 400
): { body: { success: false; error: string; code: string }; status: number } {
  return {
    body: { success: false, error: UPLOAD_ERROR_MESSAGES[code], code },
    status,
  };
}
