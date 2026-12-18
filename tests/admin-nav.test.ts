import { describe, expect, it } from "vitest";

import { findActiveGroupId, isAdminNavActive } from "@/config/admin-nav";

describe("isAdminNavActive", () => {
  it("matches a link whose href carries a query string", () => {
    // «ثبت فاکتور خرید» با ?new=1 باز می‌شود ولی pathname بدون query است
    expect(isAdminNavActive("/admin/purchase-orders", "/admin/purchase-orders?new=1")).toBe(true);
    expect(findActiveGroupId("/admin/purchase-orders")).toBe("products");
  });

  it("keeps the more specific child active instead of the parent", () => {
    expect(isAdminNavActive("/admin/products/new", "/admin/products")).toBe(false);
    expect(isAdminNavActive("/admin/products/new", "/admin/products/new")).toBe(true);
  });

  it("does not activate unrelated paths", () => {
    expect(isAdminNavActive("/admin/users", "/admin/purchase-orders?new=1")).toBe(false);
    expect(findActiveGroupId("/admin/nowhere")).toBeNull();
  });
});
