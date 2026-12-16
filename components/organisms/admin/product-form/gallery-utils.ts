import type { AdminProductDetail } from "@/types/admin-product";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";

export type GalleryImage = {
  id: string;
  /** آدرس نمایش: blob یا مسیر ذخیره‌شده */
  url: string;
  /** متن جایگزین (alt) — فقط تصویر اصلی در فرم ویرایش می‌شود */
  alt?: string;
  /** پس از آپلود موفق — تا لود تصویر سرور blob نگه داشته می‌شود */
  persistedUrl?: string;
  file?: File;
  uploading?: boolean;
  /** در حال حذف از سرور — تا پایان درخواست، لودینگ روی خود تصویر */
  deleting?: boolean;
  /** اولین بار پس از آپلود — دور زدن کش مرورگر */
  fresh?: boolean;
  /** اگر تصویر سرور لود نشد، پیش‌نمایش blob */
  preferBlob?: boolean;
};

export function isBlobUrl(url: string) {
  return url.startsWith("blob:");
}

/** نمایش تصاویر ذخیره‌شده با MIME درست (مخصوصاً AVIF) */
export function galleryDisplaySrc(url: string, fresh = false) {
  return resolvePublicImageDisplayUrl(uploadedDisplayUrl(url), { bustCache: fresh });
}

export function isRemotePersistedUrl(url: string) {
  return (
    url.startsWith("https://") || url.startsWith("/api/blob?url=")
  );
}

/** تا لود URL پایدار، پیش‌نمایش blob حفظ می‌شود */
export function galleryImageSrc(p: GalleryImage) {
  const persisted = p.persistedUrl?.trim();
  if (persisted && isRemotePersistedUrl(persisted) && !p.preferBlob) {
    return galleryDisplaySrc(persisted, p.fresh);
  }
  if (isBlobUrl(p.url)) {
    return p.url;
  }
  if (persisted && !p.preferBlob) {
    return galleryDisplaySrc(persisted, p.fresh);
  }
  return galleryDisplaySrc(p.url);
}

export function isPersistedImageUrl(url: string) {
  return !isBlobUrl(url) && url.trim().length > 0;
}

export function productImageUrls(
  extra: AdminProductDetail["catalog_extra"],
  mainImage: string | null | undefined
): string[] {
  const raw =
    extra?.image_urls?.length
      ? extra.image_urls
      : mainImage
        ? [mainImage]
        : [];
  return raw.filter((u) => isPersistedImageUrl(u));
}
