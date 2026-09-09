import { getCategoryCatalogConfig } from "@/lib/server/admin-catalog";
import type { MockAttributeValueRow } from "@/data/mock-panel-data";
import { isDatabaseEnabled } from "@/lib/prisma";
import type { AdminProductCatalogExtra } from "@/types/admin-product-catalog";
import type { ProductAttribute } from "@/types/product-detail";

function variantValueIdsForAttribute(
  catalogExtra: AdminProductCatalogExtra | null,
  attributeId: number
): Set<number> | null {
  const variants = catalogExtra?.variants;
  if (!variants?.length) return null;

  const ids = new Set<number>();
  for (const variant of variants) {
    const valueId = variant.attribute_values[attributeId];
    if (valueId != null) ids.add(valueId);
  }

  return ids.size > 0 ? ids : null;
}

function fixedValueIdsForAttribute(
  catalogExtra: AdminProductCatalogExtra | null,
  attributeId: number
): Set<number> | null {
  const ids = catalogExtra?.fixed_attribute_values?.[attributeId];
  if (!ids?.length) return null;
  return new Set(ids);
}

function buildSelectableAttribute(
  attr: { id: number; name: string; slug: string },
  rows: MockAttributeValueRow[],
  allowedIds: Set<number> | null
): ProductAttribute | null {
  const values = rows.filter((v) => !allowedIds || allowedIds.has(v.id));
  if (!values.length) return null;

  return {
    id: attr.id,
    name: attr.name,
    slug: attr.slug,
    options: values.map((v) => ({
      id: v.id,
      value: v.value,
      label: v.label?.trim() || v.value,
      price_adjustment:
        v.price_delta && v.price_delta > 0 ? v.price_delta : undefined,
    })),
  };
}

/**
 * ویژگی‌های قابل انتخاب در صفحه سینگل — ثابت + تنوع، با مقادیر ثبت‌شده در ادمین
 */
export async function resolveShopProductAttributes(
  categoryId: number,
  catalogExtra: AdminProductCatalogExtra | null,
  mockAttributes: ProductAttribute[] = []
): Promise<ProductAttribute[]> {
  if (!isDatabaseEnabled()) {
    return mockAttributes;
  }

  try {
    const config = await getCategoryCatalogConfig(categoryId);
    const attributes: ProductAttribute[] = [];
    const addedSlugs = new Set<string>();

    for (const attrId of config.attribute_ids) {
      const isFixed = config.fixed_attributes.some((a) => a.id === attrId);
      const isVariant = config.variant_attribute_ids.includes(attrId);
      if (!isFixed && !isVariant) continue;

      const attr =
        config.fixed_attributes.find((a) => a.id === attrId) ??
        config.variant_attributes.find((a) => a.id === attrId);
      if (!attr || addedSlugs.has(attr.slug)) continue;

      const allowedIds = isFixed
        ? fixedValueIdsForAttribute(catalogExtra, attrId)
        : variantValueIdsForAttribute(catalogExtra, attrId);

      if (isFixed && !allowedIds) continue;

      const built = buildSelectableAttribute(
        attr,
        config.values[attrId] ?? [],
        allowedIds
      );
      if (!built) continue;

      attributes.push(built);
      addedSlugs.add(attr.slug);
    }

    if (attributes.length > 0) return attributes;
  } catch (error) {
    console.error("resolveShopProductAttributes failed:", error);
  }

  return mockAttributes;
}
