"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminUserCreatePanel } from "@/components/organisms/admin/AdminUserCreatePanel";
import { useAdminUser } from "@/hooks/queries/use-admin-users";

interface AdminUserEditPanelProps {
  userId: number;
  onBack: () => void;
  onSaved: () => void;
}

/**
 * پنل ویرایش کاربر که از دکمهٔ «ویرایش» ستون عملیات باز می‌شود.
 *
 * موجودی کیف پول عمداً هیچ فیلدی در این فرم ندارد: کیف پول فقط از مسیرهای
 * تراکنش (شارژ/برداشت) تغییر می‌کند، نه از ویرایش مشخصات کاربر.
 */
export function AdminUserEditPanel({
  userId,
  onBack,
  onSaved,
}: AdminUserEditPanelProps) {
  const { t } = useLocale();
  const { data: user, isLoading, isError, error, refetch } = useAdminUser(userId);

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (isError || !user) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">
          {error instanceof Error ? error.message : t("admin.usersLoadError")}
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
    <AdminUserCreatePanel
      editUser={user}
      editTitleKey="admin.userEditTitle"
      focusFirstEmptyOnMount
      submitLabel={t("common.save")}
      onBack={onBack}
      onCreated={() => onSaved()}
    />
  );
}
