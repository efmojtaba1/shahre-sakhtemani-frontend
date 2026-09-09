"use client";

import { AdminProductForm } from "@/components/organisms/admin/AdminProductForm";

/** @deprecated Use AdminProductForm mode="create" */
export function AdminProductCreateWizard() {
  return <AdminProductForm mode="create" />;
}
