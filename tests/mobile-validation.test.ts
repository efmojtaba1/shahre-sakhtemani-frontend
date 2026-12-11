import { describe, expect, it } from "vitest";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

describe("isValidIranMobile", () => {
  it("شماره‌های واقعی‌نما را می‌پذیرد", () => {
    for (const value of [
      "09121234567",
      "09121112251",
      "09171112233",
      "09901234567",
      "09351234567",
      "9351234567",
      "+989121234567",
      "00989121234567",
    ]) {
      expect(isValidIranMobile(value), value).toBe(true);
    }
  });

  it("شماره‌های جعلی یا بدشکل را رد می‌کند", () => {
    for (const value of [
      "09120000000", // هفت صفر پشت سر هم
      "۰۹۱۲ ۰۰۰ ۰۰۰۰", // همان شماره با ارقام فارسی و فاصله
      "09111111111", // همه ارقام یکسان
      "09122222222",
      "09123456789", // دنباله صعودی
      "09000000000",
      "12345678901", // بدون پیشوند ۰۹
      "0912000000", // ۱۰ رقم
      "091200000000", // ۱۲ رقم
      "",
      "abc",
    ]) {
      expect(isValidIranMobile(value), value).toBe(false);
    }
  });
});

describe("normalizeIranMobile", () => {
  it("ارقام فارسی، فاصله و پیش‌شماره را نرمال می‌کند", () => {
    expect(normalizeIranMobile("۰۹۱۲ ۳۴۵ ۶۷۸۹")).toBe("09123456789");
    expect(normalizeIranMobile("+98 912 123 4567")).toBe("09121234567");
    expect(normalizeIranMobile("00989121234567")).toBe("09121234567");
  });
});
