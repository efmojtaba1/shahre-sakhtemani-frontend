const BLOB_HOST_SUFFIX = ".blob.vercel-storage.com";
const PRIVATE_BLOB_HOST_MARKER = ".private.blob.vercel-storage.com";

/** URL ذخیره‌شده در Vercel Blob */
export function isRemoteBlobImageUrl(url: string): boolean {
  if (!url.startsWith("https://")) return false;
  try {
    return new URL(url).hostname.endsWith(BLOB_HOST_SUFFIX);
  } catch {
    return false;
  }
}

/** Blob Store خصوصی — نیاز به پروکسی سرور برای نمایش */
export function isPrivateBlobImageUrl(url: string): boolean {
  if (!isRemoteBlobImageUrl(url)) return false;
  try {
    return new URL(url).hostname.includes(PRIVATE_BLOB_HOST_MARKER);
  } catch {
    return false;
  }
}
