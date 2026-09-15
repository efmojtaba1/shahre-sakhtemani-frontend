/**
 * گزینه‌های فیلتر پیشرفته فروشگاه — GET /shop/filters
 */
export interface FilterBrand {
  id: number;
  name: string;
}
export interface FilterAttributeValue {
  id: number;
  name: string;
}
export interface FilterAttribute {
  id: number;
  name: string;
  values: FilterAttributeValue[];
}
export interface PriceBounds {
  min: number;
  max: number;
}
export interface FilterOptions {
  brands: FilterBrand[];
  attributes: FilterAttribute[];
  price_bounds?: PriceBounds;
}

export async function fetchFilterOptions(apiBase: string): Promise<FilterOptions> {
  const res = await fetch(`${apiBase}/shop/filters`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
  });
  if (!res.ok) throw new Error(`filters ${res.status}`);
  const json = await res.json();
  return (json.data ?? json) as FilterOptions;
}
