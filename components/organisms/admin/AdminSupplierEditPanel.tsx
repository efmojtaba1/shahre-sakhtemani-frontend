"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminSupplierCreatePanel } from "@/components/organisms/admin/AdminSupplierCreatePanel";
import { useAdminSupplier } from "@/hooks/queries/use-admin-suppliers";

interface AdminSupplierEditPanelProps {
  supplierId: number;
  onBack: () => void;
  onSaved: () => void;
  /** عنوان دلخواه فرم (مثلا در بازگشت به فاکتور خرید) */
  title?: string;
  /** متن دلخواه دکمه ذخیره */
  submitLabel?: string;
  /** آپلود مدارک نمایش داده نشود */
  hideDocuments?: boolean;
}

/**
 * پنل ویرایش همکار که از دکمهٔ «ویرایش» لیست همکاران باز می‌شود.
 *
 * فرم مشترک ایجاد/ویرایش است؛ این پنل فقط جزئیات کامل رکورد را واکشی می‌کند
 * و در حالت ویرایش به آن می‌دهد (ردیف لیست همهٔ فیلدها مثل کد ملی و شهر را
 * ندارد، پس واکشی جزئیات لازم است).
 */
export function AdminSupplierEditPanel({
  supplierId,
  onBack,
  onSaved,
  title,
  submitLabel,
  hideDocuments = false,
}: AdminSupplierEditPanelProps) {
  const { t } = useLocale();
  const { data: supplier, isLoading, isError, error, refetch } =
    useAdminSupplier(String(supplierId));

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (isError || !supplier) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">
          {error instanceof Error ? error.message : t("admin.supplierNotFound")}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  return (
    <AdminSupplierCreatePanel
      editSupplier={supplier}
      title={title}
      submitLabel={submitLabel}
      hideDocuments={hideDocuments}
      onBack={onBack}
      onCreated={onSaved}
    />
  );
}
