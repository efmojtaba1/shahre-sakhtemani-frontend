import { use } from "react";
import { AdminSupplierDetailPanel } from "@/components/organisms/admin/AdminSupplierDetailPanel";

export const metadata = { title: "جزئیات فروشنده" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminSupplierDetailPanel id={Number(id)} />;
}
