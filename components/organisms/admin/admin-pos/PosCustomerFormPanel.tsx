"use client";

import { AdminUserCreatePanel } from "@/components/organisms/admin/AdminUserCreatePanel";
import type { AdminUserProfile, CreatedAdminUser } from "@/hooks/queries/use-admin-users";
import { ADMIN_PANEL_FADE_OVERLAY_CLASS } from "@/lib/admin-panel-layout";

interface PosCustomerFormPanelProps {
  editing: boolean;
  editingUser: AdminUserProfile | null;
  customer: { name: string; phone: string; nationalCode: string };
  onBack: () => void;
  onCreated: (user?: CreatedAdminUser) => void;
  /** فوکوس روی اولین فیلد خالی (نام) به‌جای موبایل — وقتی فرم از مسیر کد ملی باز می‌شود */
  focusNameOnMount?: boolean;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

/**
 * فرم ایجاد/ویرایش مشتری در POS — بخشی که قبلاً داخل AdminPosPanel و در یک
 * early-return رندر می‌شد. State و هندلرها در پنل می‌مانند؛ این کامپوننت فقط
 * نمایش است تا فایل اصلی قابل‌نگهداری بماند.
 */
export function PosCustomerFormPanel({
  editing,
  editingUser,
  customer,
  onBack,
  onCreated,
  focusNameOnMount = false,
  t,
}: PosCustomerFormPanelProps) {
  return (
    <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
      <AdminUserCreatePanel
        key={editing ? `edit-${editingUser?.id ?? "loading"}` : "create"}
        initialValues={
          editing
            ? undefined
                        : {
                name: customer.name,
                mobile: customer.phone,
                nationalCode: customer.nationalCode,
              }
        }
        editUser={editing ? editingUser ?? undefined : undefined}
        focusMobileOnMount={!editing && !focusNameOnMount}
        focusFirstEmptyOnMount={!editing && focusNameOnMount}
        submitLabel={
          editing
            ? t("admin.posEditCustomerAndContinue")
            : t("admin.posCreateCustomerAndContinue")
        }
        optionalCredentials
        lockRole
        onBack={onBack}
        onCreated={onCreated}
      />
    </div>
  );
}
