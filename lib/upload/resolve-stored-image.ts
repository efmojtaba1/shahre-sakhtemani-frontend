import path from "path";
import { IMAGE_CATEGORIES, type ImageCategory } from "@/config/upload";

const PUBLIC_PREFIX = "/images/";

/**
 * استخراج category و نام فایل از مسیر عمومی تصویر آپلودشده
 */
export function parsePublicImageUrl(
  url: string
): { category: ImageCategory; filename: string } | null {
  if (!url || url.startsWith("blob:")) return null;

  let normalized = url.trim();
  const queryIndex = normalized.indexOf("?");
  if (queryIndex >= 0) normalized = normalized.slice(0, queryIndex);

  if (!normalized.startsWith(PUBLIC_PREFIX)) return null;

  const segments = normalized
    .slice(PUBLIC_PREFIX.length)
    .split("/")
    .filter(Boolean);

  if (segments.length !== 2) return null;
  if (segments.some((s) => s === ".." || s === ".")) return null;

  const [category, filename] = segments;
  if (!IMAGE_CATEGORIES.includes(category as ImageCategory)) return null;
  if (!filename || !/^[a-zA-Z0-9._\u0600-\u06FF-]+$/.test(filename)) return null;

  return { category: category as ImageCategory, filename };
}

/**
 * تبدیل مسیر عمومی به مسیر فیزیکی فایل در public/images
 */
export function publicImageUrlToFilePath(url: string): string | null {
  const parsed = parsePublicImageUrl(url);
  if (!parsed) return null;

  return path.join(
    process.cwd(),
    "public",
    "images",
    parsed.category,
    parsed.filename
  );
}
