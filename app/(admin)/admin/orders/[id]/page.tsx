import { use } from "react";
import { AdminOrdersPanel } from "@/components/organisms/admin/AdminOrdersPanel";
import { AdminAdjustmentNotesPanel } from "@/components/organisms/admin/AdminAdjustmentNotesPanel";
import { AdminRefundsPanel } from "@/components/organisms/admin/AdminRefundsPanel";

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
  const orderNumber = decodeURIComponent(id);
  return (
    <>
      <AdminOrdersPanel
        initialOrderNumber={orderNumber}
        initialTab={parseTab(tab)}
      />
      {/* اصلاحیه‌های فروش — فاز ۲ (credit/debit note) */}
      <AdminAdjustmentNotesPanel orderNumber={orderNumber} />
      {/* مرجوعی‌ها — فاز ۲ */}
      <AdminRefundsPanel orderNumber={orderNumber} />
    </>
  );
}
