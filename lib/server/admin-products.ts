import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { getMockProductList } from "@/data/mock-products";
import { mem } from "@/lib/server/memory-data";
import {
  parseProductCatalogExtra,
  serializeProductCatalogExtra,
} from "@/lib/server/catalog-json";
import type { AdminProductInput, AdminProductRow } from "@/types/admin-product";
import type { AdminProductCatalogExtra } from "@/types/admin-product-catalog";
import { slugify } from "@/lib/slugify";

export type { AdminProductInput, AdminProductRow };

const globalForAdminProducts = globalThis as unknown as {
  memoryAdminProducts?: Map<number, AdminProductRow>;
};

const memoryAdminProducts =
  globalForAdminProducts.memoryAdminProducts ??
  new Map<number, AdminProductRow>();

if (process.env.NODE_ENV !== "production") {
  globalForAdminProducts.memoryAdminProducts = memoryAdminProducts;
}

function ensureMemoryAdminProductsSeeded(): void {
  if (memoryAdminProducts.size > 0) return;
  const mockStatuses: AdminProductRow["status"][] = [
    "active", "active", "active", "active", "active",
    "pending", "inactive",
  ];
  getMockProductList().forEach((p, i) => {
    memoryAdminProducts.set(p.id, {
      id: p.id,
      name: p.name,
      sku: `SKU-${p.id}`,
      slug: p.slug,
      price: p.price,
      stock: 50,
      status: mockStatuses[i] ?? "active",
      main_image: p.main_image,
      category_id: 1,
      supplier_id: 1,
    });
  });
}

function toRow(product: {
  id: number;
  nameFa: string;
  sku: string;
  slug: string;
  price: number;
  stock: number;
  isActive: boolean;
  status?: string;
  mainImage: string | null;
  categoryId: number;
  supplierId: number;
}): AdminProductRow {
  const status = product.status ?? (product.isActive ? "active" : "pending");
  return {
    id: product.id,
    name: product.nameFa,
    sku: product.sku,
    slug: product.slug,
    price: product.price,
    stock: product.stock,
    status: status as AdminProductRow["status"],
    main_image: product.mainImage,
    category_id: product.categoryId,
    supplier_id: product.supplierId,
  };
}

async function defaultSupplierAndCategory(): Promise<{
  supplierId: number;
  categoryId: number;
}> {
  const supplier = await prisma.supplier.findFirst();
  const category = await prisma.category.findFirst();
  if (!supplier || !category) {
    throw new Error("ابتدا seed را اجرا کنید: npm run db:setup");
  }
  return { supplierId: supplier.id, categoryId: category.id };
}

async function saveProductCatalogExtra(
  id: number,
  extra: Omit<AdminProductCatalogExtra, "product_id">
): Promise<void> {
  const stored: AdminProductCatalogExtra = { product_id: id, ...extra };
  mem.productCatalogExtras[id] = stored;

  if (!isDatabaseEnabled()) return;

  await prisma.product.update({
    where: { id },
    data: { catalogExtra: serializeProductCatalogExtra(extra) },
  });
}

export async function listAdminProducts(): Promise<AdminProductRow[]> {
  if (!isDatabaseEnabled()) {
    ensureMemoryAdminProductsSeeded();
    return [...memoryAdminProducts.values()];
  }

  const rows = await prisma.product.findMany({
    orderBy: { id: "desc" },
  });
  return rows.map(toRow);
}

export async function getAdminProductCatalogExtra(
  id: number
): Promise<AdminProductCatalogExtra | null> {
  if (mem.productCatalogExtras[id]) {
    return mem.productCatalogExtras[id];
  }

  if (!isDatabaseEnabled()) {
    return null;
  }

  const row = await prisma.product.findUnique({
    where: { id },
    select: {
      catalogExtra: true,
      nameFa: true,
      categoryId: true,
    },
  });
  if (!row) return null;

  const parsed = parseProductCatalogExtra(id, row.catalogExtra, {
    nameFa: row.nameFa,
    categoryId: row.categoryId,
  });
  if (parsed) {
    mem.productCatalogExtras[id] = parsed;
  }
  return parsed;
}

export async function getAdminProduct(
  id: number
): Promise<AdminProductRow | null> {
  if (!isDatabaseEnabled()) {
    ensureMemoryAdminProductsSeeded();
    return memoryAdminProducts.get(id) ?? null;
  }

  const row = await prisma.product.findUnique({ where: { id } });
  if (row) return toRow(row);

  ensureMemoryAdminProductsSeeded();
  return memoryAdminProducts.get(id) ?? null;
}

export async function createAdminProduct(
  input: AdminProductInput
): Promise<AdminProductRow> {
  const slug = input.slug?.trim() || slugify(input.name);
  const isActive = input.is_active ?? false;

  if (!isDatabaseEnabled()) {
    const id = Date.now();
    const row: AdminProductRow = {
      id,
      name: input.name,
      sku: input.sku,
      slug,
      price: input.price,
      stock: input.stock,
      status: "pending",
      main_image: input.main_image ?? null,
      category_id: input.category_id ?? 1,
      supplier_id: input.supplier_id ?? 1,
    };
    memoryAdminProducts.set(id, row);
    if (input.catalog_extra) {
      await saveProductCatalogExtra(id, input.catalog_extra);
    }
    return row;
  }

  const defaults = await defaultSupplierAndCategory();

  const row = await prisma.product.create({
    data: {
      nameFa: input.name.trim(),
      sku: input.sku.trim(),
      slug,
      price: input.price,
      stock: input.stock,
      isActive,
      mainImage: input.main_image,
      categoryId: input.category_id ?? defaults.categoryId,
      supplierId: input.supplier_id ?? defaults.supplierId,
      ...(input.catalog_extra
        ? { catalogExtra: serializeProductCatalogExtra(input.catalog_extra) }
        : {}),
    },
  });

  if (input.catalog_extra) {
    mem.productCatalogExtras[row.id] = {
      product_id: row.id,
      ...input.catalog_extra,
    };
  }

  return toRow(row);
}

export async function updateAdminProduct(
  id: number,
  input: Partial<AdminProductInput>
): Promise<AdminProductRow | null> {
  if (!isDatabaseEnabled()) {
    ensureMemoryAdminProductsSeeded();
    const existing = memoryAdminProducts.get(id);
    if (!existing) return null;
    const updated: AdminProductRow = {
      ...existing,
      name: input.name ?? existing.name,
      sku: input.sku ?? existing.sku,
      slug: input.slug ?? existing.slug,
      price: input.price ?? existing.price,
      stock: input.stock ?? existing.stock,
      status:
        input.is_active !== undefined
          ? input.is_active
            ? "active"
            : "pending"
          : existing.status,
      main_image:
        input.main_image !== undefined
          ? input.main_image
          : existing.main_image,
      category_id: input.category_id ?? existing.category_id,
    };
    memoryAdminProducts.set(id, updated);
    if (input.catalog_extra) {
      await saveProductCatalogExtra(id, input.catalog_extra);
    }
    return updated;
  }

  const row = await prisma.product.update({
    where: { id },
    data: {
      ...(input.name !== undefined
        ? {
            nameFa: input.name.trim(),
            slug: input.slug?.trim() || slugify(input.name, "product"),
          }
        : {}),
      ...(input.sku !== undefined ? { sku: input.sku.trim() } : {}),
      ...(input.slug !== undefined && input.name === undefined
        ? { slug: input.slug.trim() }
        : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.stock !== undefined ? { stock: input.stock } : {}),
      ...(input.is_active !== undefined ? { isActive: input.is_active } : {}),
      ...(input.main_image !== undefined
        ? { mainImage: input.main_image }
        : {}),
      ...(input.category_id !== undefined
        ? { categoryId: input.category_id }
        : {}),
      ...(input.supplier_id !== undefined
        ? { supplierId: input.supplier_id }
        : {}),
      ...(input.catalog_extra
        ? { catalogExtra: serializeProductCatalogExtra(input.catalog_extra) }
        : {}),
    },
  });

  if (input.catalog_extra) {
    mem.productCatalogExtras[id] = {
      product_id: id,
      ...input.catalog_extra,
    };
  }

  return toRow(row);
}

export async function toggleAdminProductStatus(
  id: number
): Promise<AdminProductRow | null> {
  if (!isDatabaseEnabled()) {
    ensureMemoryAdminProductsSeeded();
    const row = memoryAdminProducts.get(id);
    if (!row) return null;
    row.status =
      row.status === "active"
        ? "inactive"
        : row.status === "inactive" || row.status === "out_of_stock"
          ? row.stock ?? 0 > 0 ? "active" : "out_of_stock"
          : "active";
    return row;
  }

  const current = await prisma.product.findUnique({ where: { id } });
  if (!current) return null;

  const currentStatus =
    (current as Record<string, unknown>).status as string | undefined ??
    (current.isActive ? "active" : "pending");

  let nextStatus: string;
  if (currentStatus === "active") {
    nextStatus = "inactive";
  } else if (currentStatus === "inactive" || currentStatus === "out_of_stock") {
    nextStatus = current.stock > 0 ? "active" : "out_of_stock";
  } else {
    nextStatus = "active";
  }

  try {
    const row = await prisma.product.update({
      where: { id },
      data: {
        status: nextStatus,
        isActive: nextStatus === "active",
      },
    });
    return toRow(row);
  } catch {
    // Fallback if status column doesn't exist yet
    const row = await prisma.product.update({
      where: { id },
      data: { isActive: nextStatus === "active" },
    });
    return toRow(row);
  }
}

export async function listPendingAdminProducts(): Promise<AdminProductRow[]> {
  const all = await listAdminProducts();
  return all.filter((p) => p.status === "pending");
}
