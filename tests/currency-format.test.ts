import { describe, expect, it } from "vitest";

import { convertPrice, DEFAULT_EXCHANGE_RATES, formatPrice } from "@/lib/currency/index";
import { formatCardPrice } from "@/lib/currency/card-price";
import type { ExchangeRate } from "@/types";

const rates: ExchangeRate[] = [
  { id: 1, currency_code: "IRR", rate: 1, is_default: true, updated_at: "" },
  { id: 2, currency_code: "USD", rate: 0.00002, is_default: false, updated_at: "" },
  { id: 3, currency_code: "IRT", rate: 1, is_default: false, updated_at: "" },
];

describe("convertPrice", () => {
  it("returns the amount unchanged for the base currency", () => {
    expect(convertPrice(1_000_000, "IRR", rates)).toBe(1_000_000);
  });

  it("converts through the base rate", () => {
    expect(convertPrice(1_000_000, "USD", rates)).toBe(20);
  });

  it("falls back to the base rate for an unknown currency", () => {
    expect(convertPrice(500_000, "XYZ", rates)).toBe(500_000);
  });

  it("ships sane defaults", () => {
    expect(DEFAULT_EXCHANGE_RATES.find((r) => r.is_default)?.currency_code).toBe("IRR");
    expect(convertPrice(100, "IRR", DEFAULT_EXCHANGE_RATES)).toBe(100);
  });
});

describe("formatPrice", () => {
  it("uses the unit label for toman/rial prices", () => {
    expect(formatPrice(12_500, "IRR", "en")).toBe("12,500 تومان");
    expect(formatPrice(12_500, "IRT", "en")).toBe("12,500 ریال");
    expect(formatPrice(12_500, "IRR", "en", "هزار تومان")).toBe("12,500 هزار تومان");
  });

  it("formats foreign currencies with Intl", () => {
    const out = formatPrice(20, "USD", "en");
    expect(out).toContain("$");
    expect(out).toContain("20");
  });

  it("falls back to the code for an invalid currency", () => {
    const out = formatPrice(20, "BAD", "en");
    expect(out).toContain("BAD");
  });
});

describe("formatCardPrice", () => {
  it("returns a rial-style text for suffix currencies", () => {
    expect(formatCardPrice(1_000_000, "IRR", "en", rates)).toEqual({
      kind: "rial",
      text: "1,000,000 تومان",
    });
  });

  it("returns amount + symbol for USD/EUR", () => {
    expect(formatCardPrice(1_000_000, "USD", "en", rates)).toEqual({
      kind: "symbol",
      amount: "20",
      symbol: "$",
    });
  });

  it("uses the currency code when there is no known symbol", () => {
    const out = formatCardPrice(1_000_000, "AED", "en", rates);
    expect(out.kind).toBe("rial");
  });
});
