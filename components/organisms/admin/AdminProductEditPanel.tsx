"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AdminProductForm,
  AdminProductSecondaryNavAction,
  ADMIN_PRODUCT_PAGE_STACK_CLASS,
} from "@/components/organisms/admin/AdminProductForm";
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
  const { data: product, isLoading } = useAdminProduct(productId);
  const toggle = useToggleAdminProductStatus();

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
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
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.editProduct")}
        </h2>
        <div id="product-submit-slot" className="hidden sm:block" />
        <AdminProductSecondaryNavAction
          mapPickerOpen={mapPickerOpen}
          onCloseMapPicker={() => setMapPickerOpen(false)}
          productStatus={product.status}
          onTogglePublish={() => toggle.mutate(product.id)}
          togglePending={toggle.isPending}
        />
      </div>

      <AdminProductForm
        mode="edit"
        submitSlotId="product-submit-slot"
        productId={productId}
        mapPickerOpen={mapPickerOpen}
        onMapPickerOpenChange={setMapPickerOpen}
      />
    </div>
  );
}
