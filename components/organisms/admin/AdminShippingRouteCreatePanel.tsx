"use client";

import { useSearchParams } from "next/navigation";
import { AdminShippingRouteForm } from "@/components/organisms/admin/AdminShippingRouteForm";
import { shippingFormBackHref } from "@/lib/admin-shipping-back-href";

interface AdminShippingRoutePanelProps {
  routeId?: number;
}

/**
 * پنل ایجاد/ویرایش مسیر ارسال — بازگشت به همان فهرست/فرم محصول.
 */
export function AdminShippingRoutePanel({ routeId }: AdminShippingRoutePanelProps) {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const backHref = shippingFormBackHref("routes", returnTo);

  return (
    <AdminShippingRouteForm
      mode={routeId ? "edit" : "create"}
      routeId={routeId}
      backHref={backHref}
    />
  );
}

export function AdminShippingRouteCreatePanel() {
  return <AdminShippingRoutePanel />;
}

export function AdminShippingRouteEditPanel({ routeId }: { routeId: number }) {
  return <AdminShippingRoutePanel routeId={routeId} />;
}
