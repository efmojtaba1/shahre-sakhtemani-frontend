import { use } from "react";
import { AdminProductPriceEditPanel } from "@/components/organisms/admin/AdminProductPriceEditPanel";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminProductPriceEditPanel productId={id} />;
}
