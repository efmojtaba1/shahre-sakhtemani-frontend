import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import type { AdminProductRow } from "@/types/admin-product";

export type AdminProductStatusFilter = "all" | AdminProductRow["status"];

export function filterAdminProductsByStatus(
  products: AdminProductRow[],
  statusFilter: AdminProductStatusFilter
): AdminProductRow[] {
  if (statusFilter === "all") return products;
  return products.filter((row) => row.status === statusFilter);
}

export function filterAdminProducts(
  products: AdminProductRow[],
  query: string,
  statusLabel?: (status: AdminProductRow["status"]) => string
): AdminProductRow[] {
  const q = normalizeAdminSearchText(query);
  if (!q) return products;
  return products.filter((row) => {
    const localizedStatus = statusLabel?.(row.status) ?? row.status;
    const haystack = normalizeAdminSearchText(
      [row.name, row.sku, row.barcode, row.slug, row.status, localizedStatus]
        .filter(Boolean)
        .join(" ")
    );
    return haystack.includes(q);
  });
}
