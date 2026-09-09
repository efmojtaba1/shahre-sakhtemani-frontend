import { use } from "react";
import { AdminOrderDetailPanel } from "@/components/organisms/admin/AdminOrderDetailPanel";

export const metadata = { title: "جزئیات سفارش" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <AdminOrderDetailPanel id={Number(id)} />;
}
