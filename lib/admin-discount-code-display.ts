import { parseDiscountCodeInstant } from "@/lib/discount-code-datetime";
import type { MockDiscountCode } from "@/data/mock-panel-data";

export type DiscountCodeDisplayStatus = "active" | "inactive" | "expired";

export function getDiscountCodeDisplayStatus(
  row: MockDiscountCode,
  now = new Date()
): DiscountCodeDisplayStatus {
  const ends = parseDiscountCodeInstant(row.ends_at, "end");
  if (!Number.isNaN(ends.getTime()) && now > ends) {
    return "expired";
  }
  if (!row.is_active) {
    return "inactive";
  }
  const starts = parseDiscountCodeInstant(row.starts_at, "start");
  if (!Number.isNaN(starts.getTime()) && now < starts) {
    return "inactive";
  }
  return "active";
}
