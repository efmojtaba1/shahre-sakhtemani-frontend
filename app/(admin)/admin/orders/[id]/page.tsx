import { use } from "react";
import { AdminOrdersPanel } from "@/components/organisms/admin/AdminOrdersPanel";

export const metadata = { title: "سفارشات" };

function parseTab(tab: string | undefined) {
  return tab === "customer" || tab === "details" || tab === "supplier"
    ? tab
    : undefined;
}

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
      initialTab={parseTab(tab)}
    />
  );
}
