"use client";

import { AdminSupplierApplicationsListPanel } from "@/components/organisms/admin/AdminSupplierApplicationsListPanel";

/** لیست همکاران — فقط تأییدشده */
export function AdminPartnersPanel() {
  return <AdminSupplierApplicationsListPanel kind="approved-partners" showCreateButton />;
}
