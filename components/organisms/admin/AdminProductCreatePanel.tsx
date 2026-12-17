"use client";

import { useState } from "react";
import { AdminProductForm } from "@/components/organisms/admin/AdminProductForm";
import { AdminProductSecondaryNavAction } from "@/components/organisms/admin/AdminProductSecondaryNavAction";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";

/**
 * ایجاد محصول ادمین — همان فرم خطی ویرایش محصول، داخل شِل چسبان
 * با ارتفاع ثابت تا لبهٔ پایین فرم با لبهٔ پایین سایدبار هم‌تراز بماند.
 */
export function AdminProductCreatePanel({ onBack }: { onBack?: () => void }) {
  const { t } = useLocale();
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [saveState, setSaveState] = useState<{
    disabled: boolean;
    pending: boolean;
  }>({ disabled: true, pending: false });

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.catalog.createProduct")}
          </h2>
          {onBack && (
            <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
              <AdminBackIcon />
              <span>{t("common.back")}</span>
            </button>
          )}
        </div>
        <AdminProductSecondaryNavAction
          mapPickerOpen={mapPickerOpen}
          onCloseMapPicker={() => setMapPickerOpen(false)}
          saveDisabled={saveState.disabled}
          savePending={saveState.pending}
        />
      </div>

      <AdminProductForm
        mode="create"
        mapPickerOpen={mapPickerOpen}
        onMapPickerOpenChange={setMapPickerOpen}
        onSaveStateChange={setSaveState}
      />
    </div>
  );
}
