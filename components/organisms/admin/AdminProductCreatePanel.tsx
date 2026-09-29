"use client";

import { useState } from "react";
import {
  AdminProductForm,
  AdminProductSecondaryNavAction,
  ADMIN_PRODUCT_PAGE_STACK_CLASS,
} from "@/components/organisms/admin/AdminProductForm";
import { useLocale } from "@/components/providers/LocaleProvider";

/**
 * ایجاد محصول ادمین — همان فرم خطی ویرایش محصول، داخل شِل چسبان
 * با ارتفاع ثابت تا لبهٔ پایین فرم با لبهٔ پایین سایدبار هم‌تراز بماند.
 */
export function AdminProductCreatePanel() {
  const { t } = useLocale();
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.catalog.createProduct")}
        </h2>
        <div id="product-submit-slot" className="hidden sm:block" />
        <AdminProductSecondaryNavAction
          mapPickerOpen={mapPickerOpen}
          onCloseMapPicker={() => setMapPickerOpen(false)}
        />
      </div>

      <AdminProductForm
        mode="create"
        submitSlotId="product-submit-slot"
        mapPickerOpen={mapPickerOpen}
        onMapPickerOpenChange={setMapPickerOpen}
      />
    </div>
  );
}
