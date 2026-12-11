import { describe, expect, it } from "vitest";

import {
  isValidEmail,
  isValidIranMobile,
  isValidIranNationalCode,
  normalizeEmail,
  sanitizeIranMobileInput,
} from "@/lib/auth/validation";

describe("email helpers", () => {
  it("normalizes whitespace and case", () => {
    expect(normalizeEmail("  User@Example.COM ")).toBe("user@example.com");
  });

  it("accepts a normal address and rejects malformed ones", () => {
    expect(isValidEmail("user@example.com")).toBe(true);
    expect(isValidEmail("user@example")).toBe(false);
    expect(isValidEmail("user example.com")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});

describe("Iran mobile helpers", () => {
  it("normalizes +98, 0098 and 10-digit forms to 09xxxxxxxxx", () => {
    expect(sanitizeIranMobileInput("+989121234567")).toBe("09121234567");
    expect(sanitizeIranMobileInput("00989121234567")).toBe("09121234567");
    expect(sanitizeIranMobileInput("9121234567")).toBe("09121234567");
  });

  it("converts Persian digits and caps the length at 11", () => {
    expect(sanitizeIranMobileInput("۰۹۱۲۱۲۳۴۵۶۷۹۹")).toBe("09121234567");
  });

  it("accepts a real-looking number", () => {
    expect(isValidIranMobile("09121234567")).toBe(true);
    expect(isValidIranMobile("0912 123 4567")).toBe(true);
  });

  it("rejects wrong prefixes, repeated digits and full sequences", () => {
    expect(isValidIranMobile("08121234567")).toBe(false);
    expect(isValidIranMobile("09120000000")).toBe(false);
    expect(isValidIranMobile("09123456789")).toBe(false);
    expect(isValidIranMobile("0912123456")).toBe(false);
  });
});

describe("national code (same algorithm as the backend rule)", () => {
  it("accepts codes with a correct check digit", () => {
    expect(isValidIranNationalCode("0012345679")).toBe(true);
    expect(isValidIranNationalCode("1234567891")).toBe(true);
  });

  it("rejects a wrong check digit, repeated digits and wrong length", () => {
    expect(isValidIranNationalCode("0012345678")).toBe(false);
    expect(isValidIranNationalCode("1111111111")).toBe(false);
    expect(isValidIranNationalCode("12345")).toBe(false);
  });
});
