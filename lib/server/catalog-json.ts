import type { Prisma } from "@prisma/client";
import { normalizeFixedAttributeValues } from "@/lib/admin-fixed-attribute-values";
import type { AdminProductCatalogExtra } from "@/types/admin-product-catalog";

export type StoredCategoryCatalogConfig = {
  category_id: number;
  attribute_ids: number[];
  filterable_attribute_ids: number[];
  variant_attribute_ids: number[];
};

function asNumberArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  return value.map(Number).filter((n) => Number.isFinite(n));
}

export function defaultCategoryCatalogConfig(
  categoryId: number
): StoredCategoryCatalogConfig {
  return {
    category_id: categoryId,
    attribute_ids: [],
    filterable_attribute_ids: [],
    variant_attribute_ids: [],
  };
}

export function parseCategoryCatalogConfig(
  categoryId: number,
  raw: unknown
): StoredCategoryCatalogConfig {
  if (!raw || typeof raw !== "object") {
    return defaultCategoryCatalogConfig(categoryId);
  }
  const obj = raw as Record<string, unknown>;
  return {
    category_id: categoryId,
    attribute_ids: asNumberArray(obj.attribute_ids),
    filterable_attribute_ids: asNumberArray(obj.filterable_attribute_ids),
    variant_attribute_ids: asNumberArray(obj.variant_attribute_ids),
  };
}

export function serializeCategoryCatalogConfig(
  config: Omit<
    StoredCategoryCatalogConfig,
    "category_id"
  >
): Prisma.InputJsonValue {
  return {
    attribute_ids: config.attribute_ids,
    filterable_attribute_ids: config.filterable_attribute_ids,
    variant_attribute_ids: config.variant_attribute_ids,
  };
}

export function parseProductCatalogExtra(
  productId: number,
  raw: unknown,
  fallback?: { nameFa: string; categoryId: number }
): AdminProductCatalogExtra | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== "string") return null;

  return {
    product_id: productId,
    name: obj.name,
    description:
      typeof obj.description === "string" ? obj.description : undefined,
    category_id:
      typeof obj.category_id === "number"
        ? obj.category_id
        : (fallback?.categoryId ?? 0),
    image_urls: Array.isArray(obj.image_urls)
      ? obj.image_urls.filter((u): u is string => typeof u === "string")
      : [],
    main_image_index:
      typeof obj.main_image_index === "number" ? obj.main_image_index : 0,
    fixed_attribute_values: normalizeFixedAttributeValues(
      obj.fixed_attribute_values &&
        typeof obj.fixed_attribute_values === "object"
        ? (obj.fixed_attribute_values as Record<number, number | number[]>)
        : undefined
    ),
    variants: Array.isArray(obj.variants)
      ? (obj.variants as AdminProductCatalogExtra["variants"])
      : [],
    shipping:
      obj.shipping && typeof obj.shipping === "object"
        ? (obj.shipping as AdminProductCatalogExtra["shipping"])
        : {
            method: "",
            fee_basis: "per_unit",
            fee_amount: 0,
            packaging_type: "",
            scope: "iran_all",
          },
  };
}

export function serializeProductCatalogExtra(
  extra: Omit<AdminProductCatalogExtra, "product_id">
): Prisma.InputJsonValue {
  return extra as unknown as Prisma.InputJsonValue;
}
