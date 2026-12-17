"use client";

import Link from "next/link";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { PRODUCT_FORM_ID } from "./product-form/form-classes";
import { SaveIcon } from "@/components/atoms/icons/SaveIcon";

/** اکشن هدر پنل ساخت/ویرایش محصول (بازگشت، وضعیت انتشار، ذخیره). */
export function AdminProductSecondaryNavAction({
  mapPickerOpen,
  onCloseMapPicker,
  backLabelKey = "common.back",
  onBack,
  productStatus,
  onTogglePublish,
  togglePending,
  isEdit = false,
  saveDisabled = false,
  savePending = false,
}: {
  mapPickerOpen: boolean;
  onCloseMapPicker: () => void;
  backLabelKey?: string;
  /** اگر داده شود، دکمه بازگشت به‌جای لینک لیست محصولات این تابع را صدا می‌زند */
  onBack?: () => void;
  productStatus?: "active" | "pending" | "inactive" | "out_of_stock";
  onTogglePublish?: () => void;
  togglePending?: boolean;
  /** فرم ویرایش محصول؟ — لیبل «ادامه» بر اساس حالت ثبت/ویرایش */
  isEdit?: boolean;
  /** دکمهٔ ذخیرهٔ هدر غیرفعال باشد (در حال ذخیره یا فرم آماده نیست) */
  saveDisabled?: boolean;
  /** در حال ذخیره — نمایش دات لودینگ */
  savePending?: boolean;
}) {
  const { t } = useLocale();
  const isPublished = productStatus === "active";

  if (mapPickerOpen) {
    return (
      <button
        type="button"
        onClick={onCloseMapPicker}
        className={ADMIN_SECONDARY_ACTION_CLASS}
      >
        <AdminBackIcon />
        <span>
          {isEdit
            ? t("admin.catalog.continueProductEdit")
            : t("admin.catalog.continueProductCreate")}
        </span>
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {productStatus && (
        <button
          type="button"
          disabled={togglePending}
          onClick={onTogglePublish}
          className={`${ADMIN_USER_SECONDARY_ACTION_CLASS} min-h-[38px] justify-center hover:bg-orange-300/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
        >
          {isPublished
            ? (
              <>
                {/* موبایل: «توقف» کوتاه‌تر است */}
                <span className="lg:hidden">{t("admin.unpublishProductShort")}</span>
                <span className="hidden lg:inline">{t("admin.unpublishProduct")}</span>
              </>
            )
            : productStatus === "inactive" || productStatus === "out_of_stock"
              ? (
                <>
                  {/* موبایل: «انتشار» کوتاه‌تر است */}
                  <span className="lg:hidden">{t("admin.republishProductShort")}</span>
                  <span className="hidden lg:inline">{t("admin.republishProduct")}</span>
                </>
              )
              : t("admin.publishProduct")}
        </button>
      )}
      <button
        type="submit"
        form={PRODUCT_FORM_ID}
        disabled={saveDisabled}
        className={`${ADMIN_USER_SECONDARY_ACTION_CLASS} min-h-[38px] justify-center hover:bg-orange-300/20 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent`}
      >
        {savePending ? (
          <AdminLoadingState variant="dots" className="min-h-6" />
        ) : (
          <>
            <SaveIcon />
            <span>
              {isEdit ? t("common.save") : t("admin.catalog.createProduct")}
            </span>
          </>
        )}
      </button>
      {onBack ? (
        <button type="button" onClick={onBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
          <span className="max-lg:hidden">
            <AdminBackIcon />
          </span>
          <span>{t(backLabelKey)}</span>
        </button>
      ) : (
        <Link href="/admin/products" className={ADMIN_SECONDARY_ACTION_CLASS}>
          <span className="max-lg:hidden">
            <AdminBackIcon />
          </span>
          <span>{t(backLabelKey)}</span>
        </Link>
      )}
    </div>
  );
}
