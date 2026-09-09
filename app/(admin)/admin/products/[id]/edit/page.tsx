import { use } from "react";
import { AdminProductEditPanel } from "@/components/organisms/admin/AdminProductEditPanel";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminProductEditPanel productId={Number(id)} />;
}
