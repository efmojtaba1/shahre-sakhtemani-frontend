"use client";

import { use } from "react";
import { PanelShell } from "@/components/panel/PanelKit";
import { AdminProductWizard } from "@/components/panel/AdminProductWizard";

export default function AdminProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <PanelShell title="محصولات">
      <AdminProductWizard mode="edit" productId={Number(id)} />
    </PanelShell>
  );
}
