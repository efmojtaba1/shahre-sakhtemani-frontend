import { getDiscountCodeDisplayStatus } from "@/lib/admin-discount-code-display";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import type { MockDiscountCode } from "@/data/mock-panel-data";

export type DiscountCodeStatusFilter = "all" | "active" | "inactive" | "expired";
export type DiscountCodeTypeFilter = "all" | "percent" | "fixed";

/** فیلتر یکپارچه لیست — یک «همه»، بدون تکرار در دسکتاپ */
export type DiscountCodeListFilter =
  | "all"
  | "percent"
  | "fixed"
  | "active"
  | "inactive"
  | "expired";

export const DISCOUNT_CODE_LIST_FILTERS: DiscountCodeListFilter[] = [
  "all",
  "percent",
  "fixed",
  "active",
  "inactive",
  "expired",
];

export function listFilterToTypeStatus(filter: DiscountCodeListFilter): {
  typeFilter: DiscountCodeTypeFilter;
  statusFilter: DiscountCodeStatusFilter;
} {
  switch (filter) {
    case "percent":
      return { typeFilter: "percent", statusFilter: "all" };
    case "fixed":
      return { typeFilter: "fixed", statusFilter: "all" };
    case "active":
      return { typeFilter: "all", statusFilter: "active" };
    case "inactive":
      return { typeFilter: "all", statusFilter: "inactive" };
    case "expired":
      return { typeFilter: "all", statusFilter: "expired" };
    default:
      return { typeFilter: "all", statusFilter: "all" };
  }
}

export function filterDiscountCodes(
  codes: MockDiscountCode[],
  query: string,
  statusFilter: DiscountCodeStatusFilter,
  typeFilter: DiscountCodeTypeFilter,
  formatValidityDate: (isoDate: string) => string,
  formatValidityTime: (isoDate: string) => string,
  formatValueAmount: (amount: number) => string
): MockDiscountCode[] {
  let result = codes;

  if (statusFilter !== "all") {
    result = result.filter(
      (row) => getDiscountCodeDisplayStatus(row) === statusFilter
    );
  }

  if (typeFilter === "percent") {
    result = result.filter((row) => row.type === "percent");
  } else if (typeFilter === "fixed") {
    result = result.filter((row) => row.type === "fixed");
  }

  const q = normalizeAdminSearchText(query);
  if (!q) return result;

  return result.filter((row) => {
    const valueText =
      row.type === "percent"
        ? `${row.value}% ${row.value}`
        : `${formatValueAmount(row.value)} ${row.value}`;
    const searchText = [
      row.code,
      valueText,
      formatValidityDate(row.ends_at),
      formatValidityTime(row.ends_at),
      row.ends_at,
    ].join(" ");
    return normalizeAdminSearchText(searchText).includes(q);
  });
}