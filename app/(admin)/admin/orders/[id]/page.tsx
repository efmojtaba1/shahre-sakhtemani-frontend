import { use } from "react";
import { AdminOrdersPanel } from "@/components/organisms/admin/AdminOrdersPanel";
import { parseAdminOrderDetailTab } from "@/components/organisms/admin/AdminOrderDetailPanel";

export const metadata = { title: "سفارشات" };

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
    <AdminOrdersPanel
      initialOrderNumber={decodeURIComponent(id)}
      initialTab={parseAdminOrderDetailTab(tab)}
    />
  );
}
