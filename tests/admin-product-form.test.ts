import { describe, expect, it } from "vitest";

import { buildCatalogPayload, type CatalogPayloadInput } from "@/components/organisms/admin/product-form/catalog-payload";
import { addStep, parseStepsText, removeStep, serializeSteps } from "@/components/organisms/admin/product-form/order-steps";
import type { AdminProductVariantDraft } from "@/types/admin-product-catalog";

describe("order steps", () => {
  it("parses Persian digits, mixed separators, sorts and dedupes", () => {
    expect(parseStepsText("۹۶، 24, 48 24")).toEqual([24, 48, 96]);
  });

  it("drops empty, zero and non-numeric entries", () => {
    expect(parseStepsText("0, x, ")).toEqual([]);
    expect(parseStepsText("")).toEqual([]);
    // رفتار قبلی حفظ شده: غیررقم‌ها حذف می‌شوند، پس «-5» به ۵ تبدیل می‌شود
    expect(parseStepsText("-5")).toEqual([5]);
  });

  it("round-trips through serializeSteps", () => {
    expect(serializeSteps([24, 48, 96])).toBe("۲۴، ۴۸، ۹۶".replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))));
    expect(parseStepsText(serializeSteps([10, 20]))).toEqual([10, 20]);
  });

  it("adds a step from raw input, rejecting invalid input", () => {
    expect(addStep([24], "۴۸")).toEqual([24, 48]);
    expect(addStep([24], "24")).toEqual([24]);
    expect(addStep([24], "")).toBeNull();
    expect(addStep([24], "abc")).toBeNull();
    expect(addStep([24], "0")).toBeNull();
  });

  it("removes one step", () => {
    expect(removeStep([24, 48, 96], 48)).toEqual([24, 96]);
  });
});

const variant = (over: Partial<AdminProductVariantDraft> = {}): AdminProductVariantDraft => ({
  sku: "SKU-1",
  price: 100_000,
  stock: 5,
  attribute_values: {},
  ...over,
});

const base = (over: Partial<CatalogPayloadInput> = {}): CatalogPayloadInput => ({
  name: "  سیمان  ",
  description: "  توضیح  ",
  categoryId: 3,
  variants: [variant(), variant({ sku: "SKU-2", price: 200_000, credit_price: 250_000 })],
  saleType: "retail",
  steps: [24, 48],
  creditSale: false,
  shippingClass: "",
  shippingRuleIds: [1, 2],
  packagingIds: [3],
  shippingScope: "iran_all",
  shippingMapZone: { type: "circle", center: [51.4, 35.7], radius_m: 1500 },
  fixedValues: { 7: [11] },
  image_urls: ["/a.webp", "/b.webp"],
  image_alts: ["", "b"],
  mainIdx: 1,
  ...over,
});

describe("buildCatalogPayload", () => {
  it("takes price, stock and sku from the first variant and trims text", () => {
    const p = base();
    const out = buildCatalogPayload(p);
    expect(out.name).toBe("سیمان");
    expect(out.sku).toBe("SKU-1");
    expect(out.price).toBe(100_000);
    expect(out.stock).toBe(5);
    expect(out.catalog_extra.description).toBe("توضیح");
    expect(out.category_id).toBe(3);
  });

  it("turns NaN prices and stocks into zero", () => {
    const out = buildCatalogPayload(base({ variants: [variant({ price: Number.NaN, stock: Number.NaN })] }));
    expect(out.price).toBe(0);
    expect(out.stock).toBe(0);
    expect(out.catalog_extra.variants[0].price).toBe(0);
    expect(out.catalog_extra.variants[0].stock).toBe(0);
  });

  it("sends wholesale steps only for wholesale products", () => {
    expect(buildCatalogPayload(base()).wholesale_steps).toEqual([]);
    expect(buildCatalogPayload(base({ saleType: "wholesale" })).wholesale_steps).toEqual([24, 48]);
  });

  it("keeps variant credit prices only when credit sale is on and the value is positive", () => {
    const retail = buildCatalogPayload(base());
    expect(retail.catalog_extra.variants[1].credit_price).toBeNull();

    const credit = buildCatalogPayload(base({ creditSale: true }));
    expect(credit.catalog_extra.variants[1].credit_price).toBe(250_000);
    expect(credit.catalog_extra.variants[0].credit_price).toBeNull();

    const zeroCredit = buildCatalogPayload(
      base({ creditSale: true, variants: [variant({ credit_price: 0 })] })
    );
    expect(zeroCredit.catalog_extra.variants[0].credit_price).toBeNull();
  });

  it("sends the map zone only for map scope", () => {
    expect(buildCatalogPayload(base()).catalog_extra.shipping.map_zone).toBeNull();
    const zone = { type: "circle" as const, center: [51.4, 35.7] as [number, number], radius_m: 1500 };
    const mapped = buildCatalogPayload(base({ shippingScope: "map", shippingMapZone: zone }));
    expect(mapped.catalog_extra.shipping.map_zone).toEqual(zone);
  });

  it("picks main_image by index with fallbacks", () => {
    expect(buildCatalogPayload(base()).main_image).toBe("/b.webp");
    expect(buildCatalogPayload(base({ mainIdx: 9 })).main_image).toBe("/a.webp");
    expect(buildCatalogPayload(base({ image_urls: [], image_alts: [] })).main_image).toBeNull();
  });

  it("maps an empty shipping class to null and passes shipping ids through", () => {
    const out = buildCatalogPayload(base());
    expect(out.shipping_class).toBeNull();
    expect(out.catalog_extra.shipping.shipping_method_ids).toEqual([1, 2]);
    expect(out.catalog_extra.shipping.packaging_type).toEqual([3]);
    expect(buildCatalogPayload(base({ shippingClass: "heavy" })).shipping_class).toBe("heavy");
  });

  it("keeps category_id undefined at top level when no category is selected", () => {
    const out = buildCatalogPayload(base({ categoryId: null }));
    expect(out.category_id).toBeUndefined();
    expect(out.catalog_extra.category_id).toBeNull();
  });
});
