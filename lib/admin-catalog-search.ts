import { normalizeAdminSearchText } from "@/lib/admin-user-search";

/** فیلتر لیست کاتالوگ (برند، تگ، ویژگی) بر اساس نام و فیلدهای اضافی */
export function filterCatalogBySearch<T>(
  items: T[],
  query: string,
  getSearchableText: (item: T) => string
): T[] {
  const q = normalizeAdminSearchText(query);
  if (!q) return items;
  return items.filter((item) =>
    normalizeAdminSearchText(getSearchableText(item)).includes(q)
  );
}
