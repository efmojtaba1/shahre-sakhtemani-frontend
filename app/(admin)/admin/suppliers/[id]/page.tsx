import { AdminSupplierDetailPanel } from "@/components/organisms/admin/AdminSupplierDetailPanel";

export const metadata = { title: "جزئیات همکار" };

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <AdminSupplierDetailPanel
      supplierId={id}
      backHref="/admin/suppliers"
    />
  );
}
