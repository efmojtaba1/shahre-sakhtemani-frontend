"use client";

import { useSearchParams } from "next/navigation";
import { AdminShippingMethodForm } from "@/components/organisms/admin/AdminShippingMethodForm";
import { shippingFormBackHref } from "@/lib/admin-shipping-back-href";

interface AdminShippingMethodPanelProps {
  methodId?: number;
}

/**
 * پنل ایجاد/ویرایش روش ارسال — پارامتر `returnTo` (فرم محصول یا فهرست) در
 * آدرس نگه داشته می‌شود تا دکمهٔ بازگشت به همان‌جا برگردد.
 */
export function AdminShippingMethodPanel({ methodId }: AdminShippingMethodPanelProps) {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo");
  const backHref = shippingFormBackHref("methods", returnTo);

  return (
    <AdminShippingMethodForm
      mode={methodId ? "edit" : "create"}
      methodId={methodId}
      backHref={backHref}
    />
  );
}

export function AdminShippingMethodCreatePanel() {
  return <AdminShippingMethodPanel />;
}

export function AdminShippingMethodEditPanel({ methodId }: { methodId: number }) {
  return <AdminShippingMethodPanel methodId={methodId} />;
}
