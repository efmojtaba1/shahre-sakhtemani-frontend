import { describe, expect, it } from "vitest";

import {
  amountToPosPercent,
  percentToPosDiscount,
  roundPosDiscountAmount,
  switchPosDiscountType,
} from "@/lib/pos-discount";

describe("roundPosDiscountAmount", () => {
  it("rounds to the nearest thousand", () => {
    expect(roundPosDiscountAmount(14_300, 100_000)).toBe(14_000);
    expect(roundPosDiscountAmount(14_600, 100_000)).toBe(15_000);
  });

  it("never exceeds the row total", () => {
    expect(roundPosDiscountAmount(90_000, 50_000)).toBe(50_000);
  });

  it("returns 0 for non-positive or non-finite input", () => {
    expect(roundPosDiscountAmount(0, 100_000)).toBe(0);
    expect(roundPosDiscountAmount(-5_000, 100_000)).toBe(0);
    expect(roundPosDiscountAmount(Number.NaN, 100_000)).toBe(0);
    expect(roundPosDiscountAmount(5_000, 0)).toBe(0);
  });

  it("keeps the real amount when rounding would erase or overflow it", () => {
    // ردیف کوچک‌تر از هزار: رند کردن تخفیف را صفر می‌کند
    expect(roundPosDiscountAmount(700, 800)).toBe(700);
    // رند کردن از سقف رد می‌شود
    expect(roundPosDiscountAmount(1_500, 1_200)).toBe(1_200);
  });
});

describe("percentToPosDiscount", () => {
  it("converts a percent to a rounded amount", () => {
    expect(percentToPosDiscount(10, 143_000)).toBe(14_000);
  });

  it("clamps the percent to [0, 100]", () => {
    expect(percentToPosDiscount(-5, 100_000)).toBe(0);
    expect(percentToPosDiscount(150, 100_000)).toBe(100_000);
    expect(percentToPosDiscount(Number.NaN, 100_000)).toBe(0);
  });
});

describe("amountToPosPercent", () => {
  it("returns the nearest integer percent", () => {
    expect(amountToPosPercent(86_000, 1_234_567)).toBe(7);
    expect(amountToPosPercent(50_000, 100_000)).toBe(50);
  });

  it("does not round a tiny discount down to zero percent", () => {
    const raw = amountToPosPercent(17, 10_000); // 0.17%
    expect(raw).toBeGreaterThan(0);
    expect(raw).toBeLessThan(1);
  });

  it("returns 0 for invalid or empty input", () => {
    expect(amountToPosPercent(0, 100_000)).toBe(0);
    expect(amountToPosPercent(1_000, 0)).toBe(0);
    expect(amountToPosPercent(Number.NaN, 100_000)).toBe(0);
  });
});

describe("switchPosDiscountType", () => {
  const rowTotal = 1_234_567;

  it("keeps the source percent when switching percent -> amount -> percent", () => {
    const asAmount = switchPosDiscountType(
      { discount: 7, discountType: "percent" },
      "amount",
      rowTotal
    );
    expect(asAmount.discountType).toBe("amount");
    expect(asAmount.discount).toBe(86_000);
    expect(asAmount.discountPercent).toBe(7);

    const back = switchPosDiscountType(asAmount, "percent", rowTotal);
    expect(back.discountType).toBe("percent");
    expect(back.discount).toBe(7);
  });

  it("computes the percent for a manually entered amount", () => {
    const out = switchPosDiscountType(
      { discount: 50_000, discountType: "amount" },
      "percent",
      100_000
    );
    expect(out.discount).toBe(50);
    expect(out.discountPercent).toBe(50);
  });

  it("returns the same state when the type does not change", () => {
    const current = { discount: 12_000, discountType: "amount" as const, discountPercent: 9 };
    expect(switchPosDiscountType(current, "amount", rowTotal)).toEqual(current);
  });

  it("clamps a stale source percent into [0, 100]", () => {
    const out = switchPosDiscountType(
      { discount: 10_000, discountType: "amount", discountPercent: 140 },
      "percent",
      rowTotal
    );
    expect(out.discount).toBe(100);
  });
});
