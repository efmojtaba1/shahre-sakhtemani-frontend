import { use } from "react";
import { AdminShipmentsPanel } from "@/components/organisms/admin/AdminShipmentsPanel";

export const metadata = { title: "جزئیات مرسوله" };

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
    <AdminShipmentsPanel
      initialOrderNumber={decodeURIComponent(id)}
      initialTab={parseTab(tab)}
    />
  );
}
