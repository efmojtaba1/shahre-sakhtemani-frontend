import { use } from "react";
import { AdminMarketPriceFormPanel } from "@/components/organisms/admin/AdminMarketPriceFormPanel";

export const metadata = { title: "ویرایش قیمت روز" };

export default function AdminMarketPriceEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <AdminMarketPriceFormPanel editingId={id} />;
}
