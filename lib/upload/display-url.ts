import {
  isPrivateBlobImageUrl,
  isRemoteBlobImageUrl,
} from "@/lib/upload/blob-url";

/**
 * آدرس نمایش تصویر آپلودشده — API محلی، پروکسی Blob خصوصی، یا URL مستقیم
 */
export function resolvePublicImageDisplayUrl(
  url: string,
  options?: { bustCache?: boolean }
): string {
  const trimmed = url?.trim() ?? "";
  if (!trimmed || trimmed.startsWith("blob:")) return trimmed;

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    if (isPrivateBlobImageUrl(trimmed)) {
      const proxy = `/api/blob?url=${encodeURIComponent(trimmed)}`;
      return options?.bustCache ? `${proxy}&t=${Date.now()}` : proxy;
    }
    if (isRemoteBlobImageUrl(trimmed)) {
      if (!options?.bustCache) return trimmed;
      const sep = trimmed.includes("?") ? "&" : "?";
      return `${trimmed}${sep}t=${Date.now()}`;
    }
    if (!options?.bustCache) return trimmed;
    const sep = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${sep}t=${Date.now()}`;
  }

  // تصاویر public مستقیماً از همان مسیر سرو می‌شوند (Route داخلی /api/images وجود ندارد)
  return options?.bustCache ? `${trimmed}?t=${Date.now()}` : trimmed;
}
