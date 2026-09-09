import type { MockSupplierApplication } from "@/data/mock-panel-data";
import { supplierApplicationDisplayStatus } from "@/lib/admin-supplier-display";

export type AdminSupplierStatusFilter =
  | "all"
  | MockSupplierApplication["status"];

/** فیلتر وضعیت حساب در لیست همکاران (تأییدشده) */
export type AdminPartnerAccountStatusFilter = "all" | "active" | "inactive";

export function filterAdminSuppliersByStatus(
  suppliers: MockSupplierApplication[],
  statusFilter: AdminSupplierStatusFilter
): MockSupplierApplication[] {
  if (statusFilter === "all") return suppliers;
  return suppliers.filter((row) => row.status === statusFilter);
}

export function filterAdminPartnersByAccountStatus(
  partners: MockSupplierApplication[],
  accountFilter: AdminPartnerAccountStatusFilter
): MockSupplierApplication[] {
  if (accountFilter === "all") return partners;
  return partners.filter((row) => {
    const display = supplierApplicationDisplayStatus(row);
    if (accountFilter === "active") {
      return display === "approved";
    }
    return display === "inactive";
  });
}

export function filterAdminSuppliers(
  suppliers: MockSupplierApplication[],
  query: string
): MockSupplierApplication[] {
  const q = query.trim().toLowerCase();
  if (!q) return suppliers;
  return suppliers.filter((row) => {
    const haystack = [
      row.full_name,
      row.shop_name,
      row.cooperation_role,
      row.status,
      row.mobile,
      row.email,
      row.address,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}
