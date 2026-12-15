import { describe, expect, it } from "vitest";
import { shippingClassAllowsMethodType } from "@/lib/product-shipping-class";

describe("shippingClassAllowsMethodType", () => {
  it("بدون کلاس ارسال همه روش ها مجازند", () => {
    for (const type of ["post", "courier", "truck", "freight", "in_person"]) {
      expect(shippingClassAllowsMethodType("", type)).toBe(true);
      expect(shippingClassAllowsMethodType(null, type)).toBe(true);
    }
  });

  it("سبک فقط پست، پیک و حضوری", () => {
    expect(shippingClassAllowsMethodType("light", "post")).toBe(true);
    expect(shippingClassAllowsMethodType("light", "courier")).toBe(true);
    expect(shippingClassAllowsMethodType("light", "in_person")).toBe(true);
    expect(shippingClassAllowsMethodType("light", "truck")).toBe(false);
    expect(shippingClassAllowsMethodType("light", "freight")).toBe(false);
  });

  it("سنگین فقط کامیون، باربری و حضوری", () => {
    expect(shippingClassAllowsMethodType("heavy", "truck")).toBe(true);
    expect(shippingClassAllowsMethodType("heavy", "freight")).toBe(true);
    expect(shippingClassAllowsMethodType("heavy", "in_person")).toBe(true);
    expect(shippingClassAllowsMethodType("heavy", "post")).toBe(false);
    expect(shippingClassAllowsMethodType("heavy", "courier")).toBe(false);
  });

  it("حجیم فقط باربری و حضوری", () => {
    expect(shippingClassAllowsMethodType("bulky", "freight")).toBe(true);
    expect(shippingClassAllowsMethodType("bulky", "in_person")).toBe(true);
    expect(shippingClassAllowsMethodType("bulky", "truck")).toBe(false);
    expect(shippingClassAllowsMethodType("bulky", "post")).toBe(false);
  });

  it("فقط حضوری فقط تحویل حضوری", () => {
    expect(shippingClassAllowsMethodType("pickup_only", "in_person")).toBe(true);
    expect(shippingClassAllowsMethodType("pickup_only", "post")).toBe(false);
    expect(shippingClassAllowsMethodType("pickup_only", "truck")).toBe(false);
  });

  it("نوع نامشخص روش محدود نمی شود", () => {
    expect(shippingClassAllowsMethodType("bulky", null)).toBe(true);
    expect(shippingClassAllowsMethodType("pickup_only", "")).toBe(true);
  });
});
