import { describe, expect, it } from "vitest";

import {
  formatAmountDigits,
  formatIntegerDigits,
  formatMoney,
  formatMoneyInField,
  formatPersianDateNumeric,
  normalizeAmountDigits,
  toArabicIndicDigits,
  toPersianDigits,
} from "@/lib/i18n/format";

describe("digit conversion", () => {
  it("normalizes Persian and Arabic digits to Latin", () => {
    expect(normalizeAmountDigits("۱۲۳ ٤٥٦")).toBe("123 456");
  });

  it("converts Latin digits to Persian", () => {
    expect(toPersianDigits("1405")).toBe("۱۴۰۵");
  });

  it("converts Latin digits to Arabic-Indic", () => {
    expect(toArabicIndicDigits("1405")).toBe("١٤٠٥");
  });
});

describe("formatAmountDigits", () => {
  it("formats with latin digits and separators in en", () => {
    expect(formatAmountDigits(1_234_567, "en")).toBe("1,234,567");
  });

  it("uses locale digits in fa/ar and round-trips through normalize", () => {
    const fa = formatAmountDigits(1_234_567, "fa");
    expect(fa).not.toMatch(/[0-9]/);
    expect(normalizeAmountDigits(fa).replace(/[^0-9]/g, "")).toBe("1234567");

    const ar = formatAmountDigits(1_234_567, "ar");
    expect(ar).not.toMatch(/[0-9]/);
    expect(normalizeAmountDigits(ar).replace(/[^0-9]/g, "")).toBe("1234567");
  });

  it("returns an empty string for negative or non-finite amounts", () => {
    expect(formatAmountDigits(-1, "en")).toBe("");
    expect(formatAmountDigits(Number.NaN, "en")).toBe("");
  });

  it("honors Intl options", () => {
    expect(formatAmountDigits(1234.5678, "en", { maximumFractionDigits: 2 })).toBe("1,234.57");
  });
});

describe("formatIntegerDigits", () => {
  it("rounds and formats", () => {
    expect(formatIntegerDigits(12.6, "en")).toBe("13");
    expect(formatIntegerDigits(Number.NaN, "en")).toBe("");
  });
});

describe("formatMoney", () => {
  it("puts the unit after the amount in en", () => {
    expect(formatMoney(1000, "en", "تومان")).toBe("1,000 IRR");
  });

  it("places the unit before the amount when asked (LTR fields in fa)", () => {
    const out = formatMoney(1000, "fa", "تومان", { unitBeforeAmount: true });
    const idx = out.indexOf("تومان");
    expect(idx).toBe(0);
    expect(out).toContain("۱");
  });

  it("formatMoneyInField flips the unit for fa/ar only", () => {
    expect(formatMoneyInField(1000, "fa", "تومان").startsWith("تومان")).toBe(true);
    expect(formatMoneyInField(1000, "en", "تومان").endsWith("IRR")).toBe(true);
  });
});

describe("formatPersianDateNumeric", () => {
  it("returns day-month-year in the Persian calendar", () => {
    // خروجی Intl فارسی ارقام فارسی دارد
    const latin = normalizeAmountDigits(formatPersianDateNumeric("2026-12-12"));
    expect(latin).toMatch(/^\d{2}-\d{2}-\d{4}$/);
    expect(latin.endsWith("-1405")).toBe(true);
  });

  it("returns the raw string for unparseable input", () => {
    expect(formatPersianDateNumeric("not-a-date")).toBe("not-a-date");
  });
});
