import type { ProductDetail } from "@/types/product-detail";
import type { ProductListFacets } from "@/types/product-list";

/** استخراج فیلدهای فیلتر از جزئیات mock/DB */
export function buildProductListFacets(product: ProductDetail): ProductListFacets {
  const specifications = product.specifications ?? [];
  const attributes = product.attributes ?? [];

  const spec = (label: string) =>
    specifications.find((s) => s.label.includes(label))?.value;

  const weightAttr = attributes.find((a) => a.slug === "weight");
  const weight =
    weightAttr?.options[0]?.label ?? spec("وزن") ?? undefined;

  return {
    brand: product.supplier_name,
    karat: spec("عیار"),
    type: spec("نوع دانه") ?? spec("نوع"),
    weight,
  };
}

export function listShippingFlags(
  product: Pick<ProductDetail, "stock" | "price" | "flash_sale_ends_at">
) {
  return {
    fast_shipping: Boolean(product.flash_sale_ends_at) || product.stock > 20,
    free_shipping: product.price >= 150_000,
  };
}
