import { isDatabaseEnabled, prisma } from "@/lib/prisma";
import { getMockProductList, MOCK_PRODUCTS } from "@/data/mock-products";
import { normalizeProductDetail } from "@/lib/products/normalize-detail";
import { normalizeSlugForLookup } from "@/lib/slugify";
import { parseProductCatalogExtra } from "@/lib/server/catalog-json";
import { resolveShopProductAttributes } from "@/lib/server/product-shop-attributes";
import {
  buildProductListFacets,
  listShippingFlags,
} from "@/lib/shop/product-list-facets";
import type { AdminProductCatalogExtra } from "@/types/admin-product-catalog";
import type {
  ProductAttribute,
  ProductDetail,
  ProductImage,
} from "@/types/product-detail";
import type { ProductListItem } from "@/types/product-list";
import { withDbRetry } from "@/lib/db-retry";

interface ListParams {
  category?: string;
  search?: string;
}

function discountPercent(
  price: number,
  compareAt: number | null | undefined
): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

function catalogExtraToImages(
  imageUrls: string[],
  mainIndex: number,
  productName: string,
  fallbackMain: string
): ProductImage[] {
  const urls = imageUrls.length > 0 ? imageUrls : [fallbackMain];
  const mainIdx = Math.min(Math.max(0, mainIndex), urls.length - 1);

  return urls.map((url, index) => ({
    id: index + 1,
    url,
    alt: productName,
    is_main: index === mainIdx,
    sort_order: index + 1,
  }));
}

function resolveProductImages(
  row: { nameFa: string; mainImage: string | null },
  catalogExtra: AdminProductCatalogExtra | null,
  mockExtras: ProductDetail | null
): ProductImage[] {
  const fallbackMain = row.mainImage ?? "/images/products/p1.png";

  if (catalogExtra?.image_urls?.length) {
    return catalogExtraToImages(
      catalogExtra.image_urls,
      catalogExtra.main_image_index,
      row.nameFa,
      fallbackMain
    );
  }

  if (mockExtras?.images?.length) {
    return mockExtras.images;
  }

  return catalogExtraToImages([], 0, row.nameFa, fallbackMain);
}

function toListItem(
  row: {
    id: number;
    slug: string;
    nameFa: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    mainImage: string | null;
    supplier: { shopName: string } | null;
  },
  extras?: ProductDetail | null
): ProductListItem {
  const shipping = extras
    ? listShippingFlags(extras)
    : listShippingFlags({
        stock: row.stock,
        price: row.price,
        flash_sale_ends_at: null,
      });

  return {
    id: row.id,
    slug: row.slug,
    name: row.nameFa,
    price: row.price,
    compare_at_price: row.compareAtPrice,
    main_image: row.mainImage ?? "/images/products/p1.png",
    discount_percent: discountPercent(row.price, row.compareAtPrice),
    average_rating: extras?.average_rating ?? 4.5,
    reviews_count: extras?.reviews_count ?? 0,
    supplier_name: row.supplier?.shopName ?? "—",
    stock: row.stock,
    ...shipping,
    facets: extras
      ? buildProductListFacets(extras)
      : { brand: row.supplier?.shopName ?? "—" },
  };
}

function toDetail(
  row: {
    id: number;
    slug: string;
    nameFa: string;
    sku: string;
    price: number;
    compareAtPrice: number | null;
    stock: number;
    mainImage: string | null;
    supplier: { shopName: string } | null;
  },
  mockExtras: ProductDetail | null,
  catalogExtra: AdminProductCatalogExtra | null,
  shopAttributes: ProductAttribute[]
): ProductDetail {
  const images = resolveProductImages(row, catalogExtra, mockExtras);
  const mainImage =
    images.find((image) => image.is_main)?.url ??
    row.mainImage ??
    "/images/products/p1.png";

  const base: ProductDetail = {
    id: row.id,
    slug: row.slug,
    name: catalogExtra?.name?.trim() || row.nameFa,
    description:
      catalogExtra?.description?.trim() ||
      mockExtras?.description ||
      "توضیحات محصول به‌زودی تکمیل می‌شود.",
    specifications: mockExtras?.specifications ?? [
      { label: "کد محصول", value: row.sku },
      { label: "فروشنده", value: row.supplier?.shopName ?? "—" },
    ],
    sku: row.sku,
    price: row.price,
    compare_at_price: row.compareAtPrice,
    stock: row.stock,
    supplier_name: row.supplier?.shopName ?? "—",
    main_image: mainImage,
    images,
    attributes: shopAttributes,
    average_rating: mockExtras?.average_rating ?? 4.5,
    reviews_count: mockExtras?.reviews_count ?? 0,
    reviews: mockExtras?.reviews ?? [],
    flash_sale_ends_at: mockExtras?.flash_sale_ends_at ?? null,
    discount_percent: discountPercent(row.price, row.compareAtPrice),
    translations: mockExtras?.translations,
  };
  return normalizeProductDetail(base);
}

export async function listProductsFromDb(
  params: ListParams = {}
): Promise<ProductListItem[]> {
  const rows = await withDbRetry(() =>
    prisma.product.findMany({
    where: {
      isActive: true,
      ...(params.category
        ? { category: { slug: params.category } }
        : {}),
      ...(params.search
        ? {
            OR: [
              { nameFa: { contains: params.search } },
              { slug: { contains: params.search } },
            ],
          }
        : {}),
    },
      include: { supplier: true },
      orderBy: { id: "asc" },
    })
  );

  return rows.map((row) => toListItem(row, MOCK_PRODUCTS[row.slug] ?? null));
}

export async function getProductBySlugFromDb(
  slug: string
): Promise<ProductDetail | null> {
  const normalizedSlug = normalizeSlugForLookup(slug);

  const row = await withDbRetry(() =>
    prisma.product.findUnique({
      where: { slug: normalizedSlug },
      include: { supplier: true },
    })
  );

  if (!row || !row.isActive) return null;

  const catalogExtra = parseProductCatalogExtra(row.id, row.catalogExtra, {
    nameFa: row.nameFa,
    categoryId: row.categoryId,
  });
  const mockExtras = MOCK_PRODUCTS[normalizedSlug] ?? null;
  const categoryId = catalogExtra?.category_id ?? row.categoryId;
  const shopAttributes = await resolveShopProductAttributes(
    categoryId,
    catalogExtra,
    mockExtras?.attributes ?? []
  );
  return toDetail(row, mockExtras, catalogExtra, shopAttributes);
}

export async function listProductsMerged(
  params: ListParams = {}
): Promise<ProductListItem[]> {
  if (isDatabaseEnabled()) {
    try {
      const items = await listProductsFromDb(params);
      if (items.length > 0) return items;
    } catch (error) {
      console.warn("listProductsFromDb failed, using mock catalog:", error);
    }
  }

  let items = getMockProductList();
  if (params.search) {
    const q = params.search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q)
    );
  }
  return items;
}

export async function getProductBySlugMerged(
  slug: string
): Promise<ProductDetail | null> {
  const normalizedSlug = normalizeSlugForLookup(slug);

  if (isDatabaseEnabled()) {
    try {
      const product = await getProductBySlugFromDb(normalizedSlug);
      if (product) return product;
      return null;
    } catch (error) {
      console.warn("getProductBySlugFromDb failed, using mock catalog:", error);
    }
  }

  const mock = MOCK_PRODUCTS[normalizedSlug] ?? null;
  if (!mock) return null;
  return normalizeProductDetail(mock);
}
