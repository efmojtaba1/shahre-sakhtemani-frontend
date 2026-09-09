"use client";

import { AdminSupplierApplicationsListPanel } from "@/components/organisms/admin/AdminSupplierApplicationsListPanel";

/** درخواست‌های همکاری — فقط در انتظار تأیید */
export function AdminSuppliersPanel() {
  return <AdminSupplierApplicationsListPanel kind="pending-requests" />;
}
