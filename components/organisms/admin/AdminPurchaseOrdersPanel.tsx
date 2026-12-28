"use client";

import { AdminPurchaseInvoicePanel } from "@/components/organisms/admin/AdminPurchaseInvoicePanel";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ADMIN_FINANCE_UI_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_SIDEBAR_MATCH_BARE_STACK_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";

/** بازگشت از فرم فاکتور خرید: صفحه فاکتورها، تب خرید */
const PURCHASE_INVOICES_TAB_URL = "/admin/issued-invoices?tab=purchases";

/**
 * پنل فرم ثبت/ویرایش فاکتور خرید.
 *
 * لیست فاکتورهای خرید در این پنل رندر نمی‌شود؛ لیست در صفحه فاکتورها (تب خرید) است.
 * بدون درخواست باز کردن فرم (نه `?new=1` و نه `?product=ID`) مستقیم به همان تب
 * خرید می‌رود، و «لغو» فرم هم بدون یک لحظه نمایش لیست، همان تب را باز می‌کند.
 */
export function AdminPurchaseOrdersPanel({
  initialProductId,
  initialFormOpen = false,
}: {
  initialProductId?: number;
  /** فرم ثبت فاکتور مستقیما باز شود (آیتم سایدبار) */
  initialFormOpen?: boolean;
} = {}) {
  const router = useRouter();
  const formRequested = Boolean(initialProductId) || initialFormOpen;
  const [productFormFullBleed, setProductFormFullBleed] = useState(false);
  // بعد از لغو، فرم پاک‌شده حتی یک فریم هم نمایش داده نشود
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!formRequested) router.replace(PURCHASE_INVOICES_TAB_URL);
  }, [formRequested, router]);

  const goToInvoicesTab = () => {
    setLeaving(true);
    router.replace(PURCHASE_INVOICES_TAB_URL);
  };

  // در حال انتقال به تب خرید؛ هیچ لیست یا فرمی رندر نمی‌شود
  if (!formRequested || leaving) return null;

  return (
    <div
      className={`${
        productFormFullBleed
          ? ADMIN_SIDEBAR_MATCH_BARE_STACK_CLASS
          : ADMIN_SIDEBAR_MATCH_STACK_CLASS
      } ${ADMIN_MOBILE_FIXED_VIEW_CLASS} ${ADMIN_FINANCE_UI_CLASS}`}
    >
      <AdminPurchaseInvoicePanel
        initialProductId={initialProductId}
        onCancel={goToInvoicesTab}
        onProductFormOpenChange={setProductFormFullBleed}
      />
    </div>
  );
}
