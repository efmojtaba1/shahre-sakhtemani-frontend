import { use } from "react";
import { AdminShipmentsPanel } from "@/components/organisms/admin/AdminShipmentsPanel";
import { parseAdminOrderDetailTab } from "@/components/organisms/admin/AdminOrderDetailPanel";

export const metadata = { title: "جزئیات مرسوله" };

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = use(params);
  const { tab } = use(searchParams);
  return (
    <AdminShipmentsPanel
      initialOrderNumber={decodeURIComponent(id)}
      initialTab={parseAdminOrderDetailTab(tab)}
    />
  );
}
