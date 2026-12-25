"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useRef, useState } from "react";
import Link from "next/link";
import { AdminProductForm } from "@/components/organisms/admin/AdminProductForm";
import { AdminProductSecondaryNavAction } from "@/components/organisms/admin/AdminProductSecondaryNavAction";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminProduct, useToggleAdminProductStatus } from "@/hooks/queries/use-admin-products";

interface AdminProductEditPanelProps {
  productId: string;
}

/**
 * ویرایش محصول ادمین — همان فرم خطی ایجاد محصول
 */
export function AdminProductEditPanel({ productId }: AdminProductEditPanelProps) {
  const { t } = useLocale();
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  // ریشه همین کارت بوردر دار: نقشه داخل آن رندر می شود تا کل فضای داخل بوردر را بگیرد
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [saveState, setSaveState] = useState<{
    disabled: boolean;
    pending: boolean;
  }>({ disabled: true, pending: false });
  const { data: product, isLoading } = useAdminProduct(productId);
  const toggle = useToggleAdminProductStatus();

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  if (!product) {
    return (
      <p className="font-dana text-gray-500">
        {t("admin.productNotFound")}{" "}
        <Link href="/admin/products" className="text-orange-300">
          {t("common.back")}
        </Link>
      </p>
    );
  }

  return (
    <div ref={panelRef} className={`relative ${ADMIN_PRODUCT_PAGE_STACK_CLASS}`}>
      <div className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <h2 className="flex min-w-0 items-baseline gap-x-2 truncate text-lg font-morabba-medium text-zinc-700 dark:text-white" title={`${t("admin.editProduct")}: ${product.name}`}>
            <span className="shrink-0">{t("admin.editProduct")}</span>
            <span className="min-w-0 max-lg:hidden truncate font-dana text-sm font-medium text-zinc-500 dark:text-gray-300">{product.name}</span>
          </h2>
          <StatusBadge status={product.status ?? "pending"} className="shrink-0" />
        </div>
        <AdminProductSecondaryNavAction
          mapPickerOpen={mapPickerOpen}
          onCloseMapPicker={() => setMapPickerOpen(false)}
          productStatus={product.status}
          onTogglePublish={() => toggle.mutate(product.id)}
          togglePending={toggle.isPending}
          isEdit
          saveDisabled={saveState.disabled}
          savePending={saveState.pending}
        />
      </div>

      <AdminProductForm
        mode="edit"
        productId={productId}
        mapPickerOpen={mapPickerOpen}
        onMapPickerOpenChange={setMapPickerOpen}
        onSaveStateChange={setSaveState}
        overlayHostRef={panelRef}
      />
    </div>
  );
}
