import { PanelShell } from "@/components/panel/PanelKit";
import { AdminProductWizard } from "@/components/panel/AdminProductWizard";

export default function AdminProductNewPage() {
  return (
    <PanelShell title="محصولات">
      <AdminProductWizard mode="create" />
    </PanelShell>
  );
}
