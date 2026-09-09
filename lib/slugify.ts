/**
 * ساخت slug از نام/عنوان — همان زبان ورودی (فارسی، عربی، انگلیسی و …)
 * بدون تبدیل/transliterate به لاتین
 */
export function slugify(text: string, fallbackPrefix = "item"): string {
  let slug = text
    .trim()
    .normalize("NFKC")
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  slug = slug.replace(/[A-Z]/g, (ch) => ch.toLowerCase()).slice(0, 64);

  return slug || `${fallbackPrefix}-${Date.now()}`;
}

/** نرمال‌سازی slug ورودی URL برای جستجو در DB */
export function normalizeSlugForLookup(slug: string): string {
  let value = slug;
  try {
    value = decodeURIComponent(value);
  } catch {
    // از قبل decode شده
  }
  return value
    .normalize("NFKC")
    .replace(/\u200c/g, "")
    .trim();
}
