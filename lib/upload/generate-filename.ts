import { randomBytes } from "crypto";
import path from "path";
import type { OutputImageFormat } from "@/config/upload";

/**
 * تولید نام فایل یکتا و امن (بدون کاراکترهای خطرناک)
 */
export function generateSafeFilename(
  originalName: string,
  format: OutputImageFormat
): string {
  const rawBase = path.parse(originalName).name;
  const safeBase =
    rawBase
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "image";

  const suffix = randomBytes(4).toString("hex");
  return `${Date.now()}-${suffix}-${safeBase}.${format}`;
}

/**
 * اعتبارسنجی دسته — جلوگیری از path traversal
 */
export function sanitizeCategory(category: string): string | null {
  if (!/^[a-z][a-z0-9_-]{0,31}$/.test(category)) return null;
  return category;
}
