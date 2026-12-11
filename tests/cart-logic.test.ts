import { describe, expect, it } from "vitest";

import { dedupeCartItems, findMatchingCartLine } from "@/lib/cart/match";
import { buildCartLineId, normalizeCartQuantity } from "@/lib/cart/normalize";
import type { CartLineItem } from "@/types/cart-client";

const line = (over: Partial<CartLineItem> = {}): CartLineItem => ({
  lineId: "5",
  productId: 5,
  slug: "cement-t2",
  name: "سیمان",
  image: "/img.webp",
  unitPrice: 100_000,
  quantity: 1,
  ...over,
});

describe("buildCartLineId", () => {
  it("is just the product id without attributes", () => {
    expect(buildCartLineId(5)).toBe("5");
  });

  it("sorts attribute keys so the id is stable", () => {
    expect(buildCartLineId(5, { b: 2, a: 1 })).toBe("5-a:1|b:2");
  });
});

describe("normalizeCartQuantity", () => {
  it("floors and clamps to the allowed range", () => {
    expect(normalizeCartQuantity(0)).toBe(1);
    expect(normalizeCartQuantity(-3)).toBe(1);
    expect(normalizeCartQuantity(2.9)).toBe(2);
    expect(normalizeCartQuantity(150)).toBe(99);
  });

  it("parses numeric strings and rejects garbage", () => {
    expect(normalizeCartQuantity("3")).toBe(3);
    expect(normalizeCartQuantity("abc")).toBe(1);
    expect(normalizeCartQuantity(null)).toBe(1);
  });
});

describe("findMatchingCartLine", () => {
  it("prefers the exact lineId", () => {
    const items = [line({ lineId: "5" }), line({ lineId: "5-a:1", variantLabel: "a" })];
    expect(findMatchingCartLine(items, { productId: 5, slug: "cement-t2", lineId: "5-a:1" })?.lineId).toBe("5-a:1");
  });

  it("falls back to the base line when the requested variant line is missing", () => {
    const items = [line({ lineId: "5" })];
    expect(findMatchingCartLine(items, { productId: 5, slug: "cement-t2", attributes: { a: 1 } })?.lineId).toBe("5");
  });

  it("uses the only same-product line when no attributes are given", () => {
    const items = [line({ lineId: "5-a:1" })];
    expect(findMatchingCartLine(items, { productId: 5, slug: "cement-t2" })?.lineId).toBe("5-a:1");
  });

  it("returns undefined when nothing matches", () => {
    expect(findMatchingCartLine([line()], { productId: 9, slug: "other" })).toBeUndefined();
  });
});

describe("dedupeCartItems", () => {
  it("merges duplicate lines and sums their quantity", () => {
    const merged = dedupeCartItems([line({ quantity: 2 }), line({ quantity: 3 })]);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(5);
  });

  it("caps the merged quantity at the maximum", () => {
    const merged = dedupeCartItems([line({ quantity: 90 }), line({ quantity: 30 })]);
    expect(merged[0].quantity).toBe(99);
  });

  it("keeps distinct variants as separate lines", () => {
    const merged = dedupeCartItems([
      line({ lineId: "5-a:1", quantity: 1 }),
      line({ lineId: "5-a:2", quantity: 1 }),
    ]);
    expect(merged).toHaveLength(2);
  });

  it("matches the same product by slug even when productId differs", () => {
    const merged = dedupeCartItems([
      line({ productId: 5, quantity: 1 }),
      line({ productId: 6, quantity: 2 }),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0].quantity).toBe(3);
  });
});
