"use client";

import { useSearchParams } from "next/navigation";
import { AdminShippingTariffForm } from "@/components/organisms/admin/AdminShippingTariffForm";
import { shippingFormBackHref } from "@/lib/admin-shipping-back-href";

interface AdminShippingTariffPanelProps {
  tariffId?: number;
}

/**
 * پنل ایجاد/ویرایش پلهٔ تعرفهٔ مسافتی — بازگشت به همان فهرست/فرم محصول.
 */
export function AdminShippingTariffPanel({ tariffId }: AdminShippingTariffPanelProps) {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const backHref = shippingFormBackHref("tariffs", returnTo);

  return (
    <AdminShippingTariffForm
      mode={tariffId ? "edit" : "create"}
      tariffId={tariffId}
      backHref={backHref}
    />
  );
}

export function AdminShippingTariffCreatePanel() {
  return <AdminShippingTariffPanel />;
}

export function AdminShippingTariffEditPanel({ tariffId }: { tariffId: number }) {
  return <AdminShippingTariffPanel tariffId={tariffId} />;
}
