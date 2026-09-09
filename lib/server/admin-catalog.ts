import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import {
  defaultCategoryCatalogConfig,
  parseCategoryCatalogConfig,
  serializeCategoryCatalogConfig,
  type StoredCategoryCatalogConfig,
} from "@/lib/server/catalog-json";
import { mem } from "@/lib/server/memory-data";
import {
  listAttributes,
  listBrands,
  listCategoriesTree,
  listTags,
} from "@/lib/server/admin-panel";
import type {
  CatalogReadiness,
  MockAttribute,
  MockAttributeValueRow,
  MockBrand,
  MockShippingRule,
  MockTag,
} from "@/data/mock-panel-data";
import type { Category } from "@/types/models";
import {
  collectCategoryDescendantIds,
  findCategoryInTree,
} from "@/lib/admin-category-tree";
import { autoSlugFromName } from "@/lib/server/catalog-slug";

async function resolveUniqueCategorySlug(
  name: string,
  excludeId?: number
): Promise<string> {
  const base = await autoSlugFromName(name, "category");

  if (!isDatabaseEnabled()) return base;

  let candidate = base;
  let suffix = 2;
  while (suffix <= 100) {
    const existing = await prisma.category.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || (excludeId != null && existing.id === excludeId)) {
      return candidate;
    }
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return `${base}-${Date.now()}`;
}

function syncAttributeValueCounts() {
  for (const attr of mem.attributes) {
    attr.values_count = (mem.attributeValues[attr.id] ?? []).length;
  }
}

export async function getCatalogReadiness(): Promise<CatalogReadiness> {
  const [brands, tags, categories, attributes] = await Promise.all([
    listBrands(),
    listTags(),
    listCategoriesTree(),
    listAttributes(),
  ]);

  let attributeValues = 0;
  if (isDatabaseEnabled()) {
    attributeValues = await prisma.productAttributeValue.count();
  } else {
    attributeValues = Object.values(mem.attributeValues).reduce(
      (n, rows) => n + rows.length,
      0
    );
  }

  const shippingRules = await listShippingRules();

  const counts = {
    brands: brands.length,
    tags: tags.length,
    categories: categories.length,
    attributes: attributes.length,
    attribute_values: attributeValues,
    shipping_rules: shippingRules.length,
  };

  return {
    ...counts,
    ready:
      counts.brands > 0 &&
      counts.tags > 0 &&
      counts.categories > 0 &&
      counts.attributes > 0 &&
      counts.attribute_values > 0 &&
      counts.shipping_rules > 0,
  };
}

// ─── Brands ───────────────────────────────────────────────────

export async function updateBrand(
  id: number,
  input: Partial<Pick<MockBrand, "name" | "slug" | "is_active">>
): Promise<MockBrand> {
  if (!isDatabaseEnabled()) {
    const b = mem.brands.find((x) => x.id === id);
    if (!b) throw new Error("NOT_FOUND");
    if (input.name !== undefined) {
      b.name = input.name.trim();
      b.slug = await autoSlugFromName(input.name, "brand");
    }
    if (input.is_active !== undefined) b.is_active = input.is_active;
    return b;
  }
  const row = await prisma.brand.update({
    where: { id },
    data: {
      ...(input.name !== undefined
        ? {
            name: input.name.trim(),
            slug: await autoSlugFromName(input.name, "brand"),
          }
        : {}),
      ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
    },
  });
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    is_active: row.isActive,
  };
}

export async function deleteBrand(id: number): Promise<void> {
  if (!isDatabaseEnabled()) {
    mem.brands = mem.brands.filter((b) => b.id !== id);
    return;
  }
  await prisma.brand.delete({ where: { id } });
}

// ─── Tags ─────────────────────────────────────────────────────

export async function createTag(input: {
  name: string;
  slug?: string;
}): Promise<MockTag> {
  const slug = await autoSlugFromName(input.name, "tag");
  if (!isDatabaseEnabled()) {
    if (mem.tags.some((t) => t.slug === slug)) throw new Error("EXISTS");
    const tag = { id: Date.now(), name: input.name.trim(), slug };
    mem.tags.push(tag);
    return tag;
  }
  const row = await prisma.tag.create({
    data: { name: input.name.trim(), slug },
  });
  return { id: row.id, name: row.name, slug: row.slug };
}

export async function updateTag(
  id: number,
  input: Partial<Pick<MockTag, "name" | "slug">>
): Promise<MockTag> {
  if (!isDatabaseEnabled()) {
    const t = mem.tags.find((x) => x.id === id);
    if (!t) throw new Error("NOT_FOUND");
    if (input.name !== undefined) {
      t.name = input.name.trim();
      t.slug = await autoSlugFromName(input.name, "tag");
    }
    return t;
  }
  const row = await prisma.tag.update({
    where: { id },
    data: {
      ...(input.name !== undefined
        ? {
            name: input.name.trim(),
            slug: await autoSlugFromName(input.name, "tag"),
          }
        : {}),
    },
  });
  return { id: row.id, name: row.name, slug: row.slug };
}

export async function deleteTag(id: number): Promise<void> {
  if (!isDatabaseEnabled()) {
    mem.tags = mem.tags.filter((t) => t.id !== id);
    return;
  }
  await prisma.tag.delete({ where: { id } });
}

// ─── Attributes ───────────────────────────────────────────────

export async function createAttribute(input: {
  name: string;
  slug?: string;
  affects_price?: boolean;
  is_filterable?: boolean;
}): Promise<MockAttribute> {
  const slug = await autoSlugFromName(input.name, "attribute");
  if (!isDatabaseEnabled()) {
    if (mem.attributes.some((a) => a.slug === slug)) throw new Error("EXISTS");
    const attr: MockAttribute = {
      id: Date.now(),
      name: input.name.trim(),
      slug,
      values_count: 0,
      affects_price: input.affects_price ?? false,
      is_filterable: input.is_filterable ?? true,
    };
    mem.attributes.push(attr);
    mem.attributeValues[attr.id] = [];
    return attr;
  }
  const row = await prisma.productAttribute.create({
    data: { name: input.name.trim(), slug },
  });
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    values_count: 0,
    affects_price: input.affects_price ?? false,
    is_filterable: input.is_filterable ?? true,
  };
}

export async function updateAttribute(
  id: number,
  input: Partial<
    Pick<MockAttribute, "name" | "slug" | "affects_price" | "is_filterable">
  >
): Promise<MockAttribute> {
  if (!isDatabaseEnabled()) {
    const a = mem.attributes.find((x) => x.id === id);
    if (!a) throw new Error("NOT_FOUND");
    if (input.name !== undefined) {
      a.name = input.name.trim();
      a.slug = await autoSlugFromName(input.name, "attribute");
    }
    if (input.affects_price !== undefined) a.affects_price = input.affects_price;
    if (input.is_filterable !== undefined) a.is_filterable = input.is_filterable;
    return a;
  }
  const row = await prisma.productAttribute.update({
    where: { id },
    data: {
      ...(input.name !== undefined
        ? {
            name: input.name.trim(),
            slug: await autoSlugFromName(input.name, "attribute"),
          }
        : {}),
    },
  });
  const count = await prisma.productAttributeValue.count({
    where: { attributeId: id },
  });
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    values_count: count,
    affects_price: input.affects_price ?? false,
    is_filterable: input.is_filterable ?? true,
  };
}

export async function deleteAttribute(id: number): Promise<void> {
  if (!isDatabaseEnabled()) {
    mem.attributes = mem.attributes.filter((a) => a.id !== id);
    delete mem.attributeValues[id];
    return;
  }
  await prisma.productAttribute.delete({ where: { id } });
}

export async function getAttribute(id: number): Promise<MockAttribute | null> {
  const list = await listAttributes();
  return list.find((a) => a.id === id) ?? null;
}

// ─── Attribute values ─────────────────────────────────────────

function normalizeAttributeValue(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLowerCase();
}

function findDuplicateAttributeValue(
  attributeId: number,
  value: string,
  excludeId?: number
): MockAttributeValueRow | undefined {
  const normalized = normalizeAttributeValue(value);
  return (mem.attributeValues[attributeId] ?? []).find(
    (v) =>
      v.id !== excludeId && normalizeAttributeValue(v.value) === normalized
  );
}

export async function listAttributeValuesDetailed(
  attributeId: number
): Promise<MockAttributeValueRow[]> {
  if (!isDatabaseEnabled()) {
    return mem.attributeValues[attributeId] ?? [];
  }
  const rows = await prisma.productAttributeValue.findMany({
    where: { attributeId },
    orderBy: { id: "asc" },
  });
  return rows.map((r) => ({
    id: r.id,
    attribute_id: r.attributeId,
    value: r.value,
    label: r.value,
    price_delta: 0,
    sort_order: r.id,
  }));
}

export async function createAttributeValueDetailed(
  attributeId: number,
  input: {
    value: string;
    label?: string;
    price_delta?: number;
    sort_order?: number;
  }
): Promise<MockAttributeValueRow> {
  const trimmed = input.value.trim();
  if (!trimmed) throw new Error("INVALID");

  if (!isDatabaseEnabled()) {
    const list = mem.attributeValues[attributeId] ?? [];
    if (findDuplicateAttributeValue(attributeId, trimmed)) {
      throw new Error("DUPLICATE");
    }
    const item: MockAttributeValueRow = {
      id: Date.now(),
      attribute_id: attributeId,
      value: trimmed,
      label: input.label?.trim() || trimmed,
      price_delta: input.price_delta ?? 0,
      sort_order: input.sort_order ?? list.length + 1,
    };
    list.push(item);
    mem.attributeValues[attributeId] = list;
    syncAttributeValueCounts();
    return item;
  }

  const existing = await prisma.productAttributeValue.findMany({
    where: { attributeId },
    select: { id: true, value: true },
  });
  if (
    existing.some((row) => normalizeAttributeValue(row.value) === normalizeAttributeValue(trimmed))
  ) {
    throw new Error("DUPLICATE");
  }

  const row = await prisma.productAttributeValue.create({
    data: { attributeId, value: trimmed },
  });
  syncAttributeValueCounts();
  return {
    id: row.id,
    attribute_id: row.attributeId,
    value: row.value,
    label: input.label?.trim() || row.value,
    price_delta: input.price_delta ?? 0,
    sort_order: input.sort_order ?? row.id,
  };
}

export async function updateAttributeValue(
  attributeId: number,
  valueId: number,
  input: Partial<
    Pick<MockAttributeValueRow, "value" | "label" | "price_delta" | "sort_order">
  >
): Promise<MockAttributeValueRow> {
  if (!isDatabaseEnabled()) {
    const list = mem.attributeValues[attributeId] ?? [];
    const row = list.find((v) => v.id === valueId);
    if (!row) throw new Error("NOT_FOUND");
    if (input.value !== undefined) {
      const trimmed = input.value.trim();
      if (!trimmed) throw new Error("INVALID");
      if (findDuplicateAttributeValue(attributeId, trimmed, valueId)) {
        throw new Error("DUPLICATE");
      }
      row.value = trimmed;
      if (input.label === undefined) row.label = trimmed;
    }
    if (input.label !== undefined) row.label = input.label.trim() || row.value;
    if (input.price_delta !== undefined) row.price_delta = input.price_delta;
    if (input.sort_order !== undefined) row.sort_order = input.sort_order;
    return row;
  }

  if (input.value !== undefined) {
    const trimmed = input.value.trim();
    if (!trimmed) throw new Error("INVALID");
    const existing = await prisma.productAttributeValue.findMany({
      where: { attributeId },
      select: { id: true, value: true },
    });
    if (
      existing.some(
        (item) =>
          item.id !== valueId &&
          normalizeAttributeValue(item.value) === normalizeAttributeValue(trimmed)
      )
    ) {
      throw new Error("DUPLICATE");
    }
  }

  const row = await prisma.productAttributeValue.update({
    where: { id: valueId },
    data: { value: input.value?.trim() },
  });
  return {
    id: row.id,
    attribute_id: row.attributeId,
    value: row.value,
    label: input.label?.trim() || row.value,
    price_delta: input.price_delta ?? 0,
    sort_order: input.sort_order ?? row.id,
  };
}

export async function deleteAttributeValue(
  attributeId: number,
  valueId: number
): Promise<void> {
  if (!isDatabaseEnabled()) {
    mem.attributeValues[attributeId] = (
      mem.attributeValues[attributeId] ?? []
    ).filter((v) => v.id !== valueId);
    syncAttributeValueCounts();
    return;
  }
  await prisma.productAttributeValue.delete({ where: { id: valueId } });
  syncAttributeValueCounts();
}

// ─── Categories ───────────────────────────────────────────────

export function mergeCategoryAttributeConfig(input: {
  attribute_ids: number[];
  filterable_attribute_ids?: number[];
  variant_attribute_ids?: number[];
}): {
  attribute_ids: number[];
  filterable_attribute_ids: number[];
  variant_attribute_ids: number[];
} {
  const attribute_ids = [...new Set(input.attribute_ids)];
  const variant_attribute_ids = (input.variant_attribute_ids ?? []).filter((id) =>
    attribute_ids.includes(id)
  );
  const filterable_attribute_ids = (
    input.filterable_attribute_ids ?? []
  ).filter((id) => attribute_ids.includes(id));
  return { attribute_ids, filterable_attribute_ids, variant_attribute_ids };
}

/** سازگاری با API قدیمی fixed + variant */
export function mergeCategoryAttributeConfigLegacy(
  fixed_attribute_ids: number[],
  variant_attribute_ids: number[]
): ReturnType<typeof mergeCategoryAttributeConfig> {
  const variant = [...new Set(variant_attribute_ids)];
  const attribute_ids = [
    ...new Set([
      ...fixed_attribute_ids.filter((id) => !variant.includes(id)),
      ...variant,
    ]),
  ];
  return mergeCategoryAttributeConfig({
    attribute_ids,
    filterable_attribute_ids: [],
    variant_attribute_ids: variant,
  });
}

export function splitCategoryAttributeConfig(cfg: {
  attribute_ids: number[];
  filterable_attribute_ids?: number[];
  variant_attribute_ids: number[];
}): {
  attribute_ids: number[];
  filterable_attribute_ids: number[];
  variant_attribute_ids: number[];
} {
  return {
    attribute_ids: [...cfg.attribute_ids],
    filterable_attribute_ids: [...(cfg.filterable_attribute_ids ?? [])],
    variant_attribute_ids: [...cfg.variant_attribute_ids],
  };
}

/** @deprecated use splitCategoryAttributeConfig */
export function splitCategoryAttributeConfigLegacy(cfg: {
  attribute_ids: number[];
  variant_attribute_ids: number[];
}): { fixed_attribute_ids: number[]; variant_attribute_ids: number[] } {
  const variant_attribute_ids = [...cfg.variant_attribute_ids];
  const fixed_attribute_ids = cfg.attribute_ids.filter(
    (id) => !variant_attribute_ids.includes(id)
  );
  return { fixed_attribute_ids, variant_attribute_ids };
}

async function getCategoryCatalogRaw(
  categoryId: number
): Promise<StoredCategoryCatalogConfig> {
  if (mem.categoryCatalog[categoryId]) {
    return mem.categoryCatalog[categoryId];
  }

  if (!isDatabaseEnabled()) {
    const cfg = defaultCategoryCatalogConfig(categoryId);
    mem.categoryCatalog[categoryId] = cfg;
    return cfg;
  }

  const row = await prisma.category.findUnique({
    where: { id: categoryId },
    select: { catalogConfig: true },
  });
  const cfg = parseCategoryCatalogConfig(categoryId, row?.catalogConfig);
  mem.categoryCatalog[categoryId] = cfg;
  return cfg;
}

export function preloadCategoryCatalogFromRows(
  rows: { id: number; catalogConfig: unknown }[]
) {
  for (const row of rows) {
    mem.categoryCatalog[row.id] = parseCategoryCatalogConfig(
      row.id,
      row.catalogConfig
    );
  }
}
function enrichCategoryNode(cat: Category): Category {
  const cfg =
    mem.categoryCatalog[cat.id] ?? defaultCategoryCatalogConfig(cat.id);
  return {
    ...cat,
    attribute_ids: cfg.attribute_ids,
    filterable_attribute_ids: cfg.filterable_attribute_ids,
    variant_attribute_ids: cfg.variant_attribute_ids,
    children: cat.children?.map(enrichCategoryNode),
  };
}

export function enrichCategoryTree(tree: Category[]): Category[] {
  return tree.map(enrichCategoryNode);
}

export async function getCategoryCatalogConfig(categoryId: number) {
  const cfg = await getCategoryCatalogRaw(categoryId);
  const allAttrs = await listAttributes();
  const fixed = allAttrs.filter(
    (a) =>
      cfg.attribute_ids.includes(a.id) &&
      !cfg.variant_attribute_ids.includes(a.id)
  );
  const variant = allAttrs.filter((a) =>
    cfg.variant_attribute_ids.includes(a.id)
  );
  const values: Record<number, MockAttributeValueRow[]> = {};
  for (const id of cfg.attribute_ids) {
    values[id] = await listAttributeValuesDetailed(id);
  }
  return {
    ...cfg,
    filterable_attribute_ids: cfg.filterable_attribute_ids ?? [],
    fixed_attributes: fixed,
    variant_attributes: variant,
    values,
  };
}

export async function setCategoryCatalogConfig(
  categoryId: number,
  config: {
    attribute_ids: number[];
    filterable_attribute_ids: number[];
    variant_attribute_ids: number[];
  }
) {
  const stored: StoredCategoryCatalogConfig = {
    category_id: categoryId,
    attribute_ids: config.attribute_ids,
    filterable_attribute_ids: config.filterable_attribute_ids,
    variant_attribute_ids: config.variant_attribute_ids,
  };
  mem.categoryCatalog[categoryId] = stored;

  if (!isDatabaseEnabled()) return;

  await prisma.category.update({
    where: { id: categoryId },
    data: { catalogConfig: serializeCategoryCatalogConfig(config) },
  });
}

function resolveCategoryCatalogInput(input: {
  attribute_ids?: number[];
  filterable_attribute_ids?: number[];
  variant_attribute_ids?: number[];
  fixed_attribute_ids?: number[];
}) {
  if (input.attribute_ids !== undefined) {
    return mergeCategoryAttributeConfig({
      attribute_ids: input.attribute_ids,
      filterable_attribute_ids: input.filterable_attribute_ids,
      variant_attribute_ids: input.variant_attribute_ids,
    });
  }
  if (
    input.fixed_attribute_ids !== undefined ||
    input.variant_attribute_ids !== undefined
  ) {
    return mergeCategoryAttributeConfigLegacy(
      input.fixed_attribute_ids ?? [],
      input.variant_attribute_ids ?? []
    );
  }
  return mergeCategoryAttributeConfig({
    attribute_ids: [],
    filterable_attribute_ids: [],
    variant_attribute_ids: [],
  });
}

export async function createCategory(input: {
  name: string;
  slug?: string;
  parent_id?: number | null;
  attribute_ids?: number[];
  filterable_attribute_ids?: number[];
  variant_attribute_ids?: number[];
  fixed_attribute_ids?: number[];
}): Promise<Category> {
  const slug = await resolveUniqueCategorySlug(input.name);
  const catalogConfig = resolveCategoryCatalogInput(input);
  if (isDatabaseEnabled()) {
    const row = await prisma.category.create({
      data: {
        nameFa: input.name.trim(),
        slug,
        parentId: input.parent_id ?? null,
        isActive: true,
        sortOrder: 0,
        catalogConfig: serializeCategoryCatalogConfig(catalogConfig),
      },
    });
    mem.categoryCatalog[row.id] = {
      category_id: row.id,
      ...catalogConfig,
    };
    const node: Category = {
      id: row.id,
      parent_id: row.parentId,
      slug: row.slug,
      image: row.image,
      sort_order: row.sortOrder,
      is_active: row.isActive,
      translations: [{ locale: "fa", name: row.nameFa, slug: row.slug }],
    };
    return enrichCategoryNode(node);
  }

  const node: Category = {
    id: Date.now(),
    parent_id: input.parent_id ?? null,
    slug,
    image: null,
    sort_order: 0,
    is_active: true,
    translations: [{ locale: "fa", name: input.name.trim(), slug }],
    children: [],
  };

  if (input.parent_id) {
    const parent = findCategory(mem.categoryTree, input.parent_id);
    if (parent) {
      parent.children = parent.children ?? [];
      parent.children.push(node);
    }
  } else {
    mem.categoryTree.push(node);
  }

  await setCategoryCatalogConfig(node.id, catalogConfig);

  return enrichCategoryNode(node);
}

async function isInvalidCategoryParentMove(
  categoryId: number,
  newParentId: number | null
): Promise<boolean> {
  if (newParentId == null) return false;
  if (newParentId === categoryId) return true;

  if (isDatabaseEnabled()) {
    let current: number | null = newParentId;
    const visited = new Set<number>();
    while (current != null) {
      if (current === categoryId) return true;
      if (visited.has(current)) break;
      visited.add(current);
      const row: { parentId: number | null } | null =
        await prisma.category.findUnique({
          where: { id: current },
          select: { parentId: true },
        });
      if (!row) break;
      current = row.parentId;
    }
    return false;
  }

  const node = findCategoryInTree(mem.categoryTree, categoryId);
  if (!node) return true;
  return collectCategoryDescendantIds(node).includes(newParentId);
}

function removeCategoryNode(tree: Category[], id: number): Category | undefined {
  for (let i = 0; i < tree.length; i++) {
    const node = tree[i]!;
    if (node.id === id) {
      return tree.splice(i, 1)[0];
    }
    const children = node.children ?? [];
    const removed = removeCategoryNode(children, id);
    if (removed) {
      node.children = children;
      return removed;
    }
  }
  return undefined;
}

function insertCategoryNode(
  tree: Category[],
  node: Category,
  parentId: number | null
): void {
  if (parentId == null) {
    tree.push(node);
    return;
  }
  const parent = findCategory(mem.categoryTree, parentId);
  if (!parent) {
    tree.push(node);
    return;
  }
  parent.children = parent.children ?? [];
  parent.children.push(node);
}

function resolveCategoryCatalogUpdate(
  input: {
    attribute_ids?: number[];
    filterable_attribute_ids?: number[];
    variant_attribute_ids?: number[];
    fixed_attribute_ids?: number[];
  },
  existingCfg: StoredCategoryCatalogConfig
) {
  const existingSplit = splitCategoryAttributeConfig(existingCfg);
  const catalogConfig =
    input.attribute_ids !== undefined ||
    input.filterable_attribute_ids !== undefined ||
    input.variant_attribute_ids !== undefined
      ? mergeCategoryAttributeConfig({
          attribute_ids: input.attribute_ids ?? existingSplit.attribute_ids,
          filterable_attribute_ids:
            input.filterable_attribute_ids ??
            existingSplit.filterable_attribute_ids,
          variant_attribute_ids:
            input.variant_attribute_ids ?? existingSplit.variant_attribute_ids,
        })
      : input.fixed_attribute_ids !== undefined ||
          input.variant_attribute_ids !== undefined
        ? mergeCategoryAttributeConfigLegacy(
            input.fixed_attribute_ids ??
              existingSplit.attribute_ids.filter(
                (aid) => !existingSplit.variant_attribute_ids.includes(aid)
              ),
            input.variant_attribute_ids ?? existingSplit.variant_attribute_ids
          )
        : existingSplit;
  return { existingCfg, catalogConfig };
}

export async function updateCategory(
  id: number,
  input: {
    name?: string;
    parent_id?: number | null;
    attribute_ids?: number[];
    filterable_attribute_ids?: number[];
    variant_attribute_ids?: number[];
    fixed_attribute_ids?: number[];
  }
): Promise<Category> {
  if (isDatabaseEnabled()) {
    const row = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        nameFa: true,
        slug: true,
        parentId: true,
        image: true,
        sortOrder: true,
        isActive: true,
        catalogConfig: true,
      },
    });
    if (!row) throw new Error("NOT_FOUND");

    const existingCfg = parseCategoryCatalogConfig(id, row.catalogConfig);
    mem.categoryCatalog[id] = existingCfg;
    const { catalogConfig } = resolveCategoryCatalogUpdate(input, existingCfg);

    if (input.parent_id !== undefined) {
      if (await isInvalidCategoryParentMove(id, input.parent_id)) {
        throw new Error("INVALID_PARENT");
      }
    }

    const updateData: {
      nameFa?: string;
      slug?: string;
      parentId?: number | null;
      catalogConfig?: ReturnType<typeof serializeCategoryCatalogConfig>;
    } = {};

    if (input.name?.trim()) {
      const trimmed = input.name.trim();
      if (trimmed !== row.nameFa) {
        updateData.nameFa = trimmed;
        updateData.slug = await resolveUniqueCategorySlug(trimmed, id);
      }
    }

    if (input.parent_id !== undefined && input.parent_id !== row.parentId) {
      updateData.parentId = input.parent_id;
    }

    const hasCatalogInput =
      input.attribute_ids !== undefined ||
      input.filterable_attribute_ids !== undefined ||
      input.variant_attribute_ids !== undefined ||
      input.fixed_attribute_ids !== undefined;

    if (hasCatalogInput) {
      updateData.catalogConfig = serializeCategoryCatalogConfig(catalogConfig);
      mem.categoryCatalog[id] = {
        category_id: id,
        ...catalogConfig,
      };
    }

    let updated = row;
    if (Object.keys(updateData).length > 0) {
      try {
        updated = await prisma.category.update({
          where: { id },
          data: updateData,
          select: {
            id: true,
            nameFa: true,
            slug: true,
            parentId: true,
            image: true,
            sortOrder: true,
            isActive: true,
            catalogConfig: true,
          },
        });
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === "P2002"
        ) {
          throw new Error("SLUG_CONFLICT");
        }
        throw error;
      }
    }

    const node: Category = {
      id: updated.id,
      parent_id: updated.parentId,
      slug: updated.slug,
      image: updated.image,
      sort_order: updated.sortOrder,
      is_active: updated.isActive,
      translations: [
        { locale: "fa", name: updated.nameFa, slug: updated.slug },
      ],
    };
    return enrichCategoryNode(node);
  }

  const existingCfg = await getCategoryCatalogRaw(id);
  const { catalogConfig } = resolveCategoryCatalogUpdate(input, existingCfg);

  let node = findCategory(mem.categoryTree, id);
  if (!node) throw new Error("NOT_FOUND");

  if (input.parent_id !== undefined) {
    if (await isInvalidCategoryParentMove(id, input.parent_id)) {
      throw new Error("INVALID_PARENT");
    }
    const removed = removeCategoryNode(mem.categoryTree, id);
    if (!removed) throw new Error("NOT_FOUND");
    removed.parent_id = input.parent_id;
    insertCategoryNode(mem.categoryTree, removed, input.parent_id);
    node = removed;
  }

  if (input.name?.trim()) {
    const trimmed = input.name.trim();
    const slug = await resolveUniqueCategorySlug(trimmed, id);
    node.slug = slug;
    node.translations = [{ locale: "fa", name: trimmed, slug }];
  }

  await setCategoryCatalogConfig(id, catalogConfig);

  return enrichCategoryNode(node);
}

function findCategory(
  tree: Category[],
  id: number
): Category | undefined {
  for (const c of tree) {
    if (c.id === id) return c;
    if (c.children?.length) {
      const found = findCategory(c.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

// ─── Shipping rules (memory-first) ──────────────────────────────

export async function listShippingRules(): Promise<MockShippingRule[]> {
  return [...mem.shippingRules].sort((a, b) => a.sort_order - b.sort_order);
}

export async function createShippingRule(
  input: Omit<MockShippingRule, "id">
): Promise<MockShippingRule> {
  const rule: MockShippingRule = {
    id: Date.now(),
    ...input,
  };
  mem.shippingRules.push(rule);
  return rule;
}

export async function updateShippingRule(
  id: number,
  input: Partial<Omit<MockShippingRule, "id">>
): Promise<MockShippingRule> {
  const rule = mem.shippingRules.find((r) => r.id === id);
  if (!rule) throw new Error("NOT_FOUND");
  Object.assign(rule, input);
  return rule;
}

export async function deleteShippingRule(id: number): Promise<void> {
  mem.shippingRules = mem.shippingRules.filter((r) => r.id !== id);
}
