import type { ProductListItem } from "@/types/product-list";

export type ShopFacetKey = "brand" | "karat" | "type" | "weight";

export interface ShopProductFilters {
  priceMin: number;
  priceMax: number;
  inStockOnly: boolean;
  discountOnly: boolean;
  fastShipping: boolean;
  freeShipping: boolean;
  facets: Record<ShopFacetKey, string[]>;
}

export interface PriceBounds {
  min: number;
  max: number;
}

export function getPriceBounds(products: ProductListItem[]): PriceBounds {
  if (products.length === 0) return { min: 0, max: 0 };
  const prices = products.map((p) => p.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function createDefaultShopFilters(bounds: PriceBounds): ShopProductFilters {
  return {
    priceMin: bounds.min,
    priceMax: bounds.max,
    inStockOnly: true,
    discountOnly: false,
    fastShipping: false,
    freeShipping: false,
    facets: { brand: [], karat: [], type: [], weight: [] },
  };
}

export function extractFacetOptions(
  products: ProductListItem[],
  key: ShopFacetKey
): string[] {
  const values = new Set<string>();
  for (const p of products) {
    const v = p.facets?.[key]?.trim();
    if (v) values.add(v);
  }
  return [...values].sort((a, b) => a.localeCompare(b, "fa"));
}

export function applyShopProductFilters(
  products: ProductListItem[],
  filters: ShopProductFilters
): ProductListItem[] {
  return products.filter((p) => {
    if (p.price < filters.priceMin || p.price > filters.priceMax) return false;
    if (filters.inStockOnly && (p.stock ?? 0) <= 0) return false;
    if (filters.discountOnly && !(p.discount_percent && p.discount_percent > 0)) {
      return false;
    }
    if (filters.fastShipping && !p.fast_shipping) return false;
    if (filters.freeShipping && !p.free_shipping) return false;

    for (const key of Object.keys(filters.facets) as ShopFacetKey[]) {
      const selected = filters.facets[key];
      if (selected.length === 0) continue;
      const value = p.facets?.[key];
      if (!value || !selected.includes(value)) return false;
    }
    return true;
  });
}
