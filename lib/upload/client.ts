import type { ImageCategory, OutputImageFormat } from "@/config/upload";
import { backendUrlFor } from "@/lib/query/fetcher";
import { UPLOAD_ERROR_MESSAGES } from "@/lib/upload/errors";
import type {
  ImageDeleteResponse,
  ImageResizeMode,
  ImageUploadResponse,
} from "@/types/upload";

export interface UploadImageParams {
  file: File;
  category: ImageCategory;
  format?: OutputImageFormat;
  resizeMode?: ImageResizeMode;
  customWidth?: number;
  percentage?: number;
  originalWidth?: number;
}

/**
 * ارسال تصویر به API Route آپلود Next.js
 */
export async function uploadImage(
  params: UploadImageParams
): Promise<ImageUploadResponse> {
  const formData = new FormData();
  formData.append("file", params.file);
  formData.append("category", params.category);
  formData.append("format", params.format ?? "avif");
  formData.append("resizeMode", params.resizeMode ?? "auto");
  formData.append("customWidth", String(params.customWidth ?? 1200));
  formData.append("percentage", String(params.percentage ?? 50));
  formData.append("originalWidth", String(params.originalWidth ?? 0));

  try {
    // مسیر مستقیم API (api.shahrsakhtemani.ir) + credentials include:
    // کوکی httpOnly نشست روی دامنهٔ API است و در درخواست هم‌مبدأ www نمی‌آید (401).
    const res = await fetch(backendUrlFor("/backend/admin/uploads"), {
      method: "POST",
      body: formData,
      credentials: "include",
    });
    const data = (await res.json()) as ImageUploadResponse;

    if (!res.ok && data.success === false) {
      return data;
    }

    if (!data.success) {
      return {
        success: false,
        error: UPLOAD_ERROR_MESSAGES.SERVER_ERROR,
        code: "SERVER_ERROR",
      };
    }

    return data;
  } catch {
    return {
      success: false,
      error: UPLOAD_ERROR_MESSAGES.NETWORK_ERROR,
      code: "NETWORK_ERROR",
    };
  }
}

/**
 * حذف تصویر ذخیره‌شده از دیسک (مسیر /images/{category}/...)
 */
export async function deleteImage(): Promise<ImageDeleteResponse> {
  // بک‌اند لاراول فعلاً endpoint حذف تصویر ندارد؛ حذف فقط از لیست فرم انجام می‌شود
  // و فایل آپلودشده بی‌استفاده می‌ماند (بدون خطای شبکه در کنسول).
  return { success: true };
}
