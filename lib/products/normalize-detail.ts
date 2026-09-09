import { mergeDefaultCoffeeAttributes } from "@/lib/products/default-attributes";
import type { ProductDetail, ProductSpecification } from "@/types/product-detail";

const DEFAULT_DESCRIPTION = "توضیحات محصول به‌زودی تکمیل می‌شود.";

export function mergeDefaultSpecifications(
  sku: string,
  supplierName: string,
  specifications: ProductSpecification[] = []
): ProductSpecification[] {
  const rows = [...specifications];
  const labels = new Set(rows.map((r) => r.label));
  const prefix: ProductSpecification[] = [];
  if (!labels.has("کد محصول")) {
    prefix.push({ label: "کد محصول", value: sku });
  }
  if (!labels.has("فروشنده")) {
    prefix.push({ label: "فروشنده", value: supplierName });
  }
  return [...prefix, ...rows];
}

/** داده یکسان برای بخش توضیحات و مشخصات در همه صفحات سینگل */
export function normalizeProductDetail(product: ProductDetail): ProductDetail {
  const description = product.description?.trim() || DEFAULT_DESCRIPTION;

  return {
    ...product,
    description,
    specifications: mergeDefaultSpecifications(
      product.sku,
      product.supplier_name,
      product.specifications ?? []
    ),
    attributes: mergeDefaultCoffeeAttributes(product.attributes),
  };
}
