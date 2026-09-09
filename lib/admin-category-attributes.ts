import type { Category } from "@/types/models";

export function getCategoryAttributeSelection(cat: Category) {
  return {
    attributeIds: [...(cat.attribute_ids ?? [])],
    filterableIds: [...(cat.filterable_attribute_ids ?? [])],
    variantIds: [...(cat.variant_attribute_ids ?? [])],
  };
}

export function pruneDependentAttributeIds(
  attributeIds: number[],
  filterableIds: number[],
  variantIds: number[]
) {
  const idSet = new Set(attributeIds);
  return {
    filterableIds: filterableIds.filter((id) => idSet.has(id)),
    variantIds: variantIds.filter((id) => idSet.has(id)),
  };
}

export function filterAttributeOptions(
  options: { id: number; name: string }[],
  allowedIds: number[]
) {
  const allowed = new Set(allowedIds);
  return options.filter((o) => allowed.has(Number(o.id)));
}
