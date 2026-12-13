"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import {
  adminActionGrowClass,
  ADMIN_ACTION_DANGER,
  ADMIN_ACTION_DELETE_TEXT,
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
  ADMIN_ACTION_WARNING,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";

/** رنگ دکمهٔ عملیات اضافه — برای عملیاتی مثل فعال/غیرفعال‌کردن وضعیت */
export type AdminCatalogExtraActionVariant =
  | "neutral"
  | "success"
  | "warning"
  | "danger";

const EXTRA_ACTION_VARIANT_CLASS: Record<AdminCatalogExtraActionVariant, string> = {
  neutral: ADMIN_ACTION_NEUTRAL,
  success: ADMIN_ACTION_SUCCESS,
  warning: ADMIN_ACTION_WARNING,
  danger: ADMIN_ACTION_DANGER,
};

export interface AdminCatalogExtraAction {
  label: string;
  onClick: () => void;
  active?: boolean;
  /** رنگ دکمه — پیش‌فرض neutral */
  variant?: AdminCatalogExtraActionVariant;
  /** غیرفعال حین ارسال درخواست */
  disabled?: boolean;
  /** متن بلندترِ حالت دیگر — فقط برای رزرو عرض، تا با تغییر وضعیت عرض دکمه تغییر نکند */
  reserveLabel?: string;
}

interface AdminCatalogTableActionsProps {
  isEditing: boolean;
  onSave: () => void;
  onCancel: () => void;
  onEdit: () => void;
  onDelete: () => void;
  savePending?: boolean;
  extraActions?: AdminCatalogExtraAction[];
  /** فقط دکمه حذف — مثلاً لیست تعرفه ارسال */
  deleteOnly?: boolean;
  /** فقط دکمه ویرایش — مثلاً استان‌ها و شهرها */
  editOnly?: boolean;
  stopRowClick?: boolean;
  fillColumn?: boolean;
  /** ردیف عملیات در موبایل فشرده‌تر (بدون min-w-[11rem]) */
  compactMobile?: boolean;
  /**
   * دکمه‌های یک ردیف هرگز به خط بعد نشکنند (حتی وقتی سلول تنگ است).
   * در لیست‌هایی که همهٔ دکمه‌ها باید در یک خط دیده شوند.
   */
  nowrap?: boolean;
  /** کلاس اضافه روی دکمه‌ها در موبایل — جایگزین padding پیش‌فرض compactMobile */
  buttonMobileClass?: string;
  /** کلاس اضافه روی دکمه‌ها در دسکتاپ */
  buttonDesktopClass?: string;
  /** کلاس اضافه روی ردیف دکمه‌ها (مثلاً max-lg:flex-wrap وقتی nowrap فقط در دسکتاپ لازم است) */
  rowClassName?: string;
}

export function AdminCatalogTableActions({
  isEditing,
  onSave,
  onCancel,
  onEdit,
  onDelete,
  savePending = false,
  extraActions = [],
  deleteOnly = false,
  editOnly = false,
  stopRowClick = false,
  fillColumn = false,
  compactMobile = false,
  nowrap = false,
  buttonMobileClass: buttonMobileClassOverride,
  buttonDesktopClass = "",
  rowClassName = "",
}: AdminCatalogTableActionsProps) {
  const { t } = useLocale();
  const buttonGrow = adminActionGrowClass(fillColumn);
  const rowClass = `${adminTableActionsRowClass(
    fillColumn,
    compactMobile,
    nowrap
  )}${rowClassName ? ` ${rowClassName}` : ""}`;
  const buttonMobileClass =
    buttonMobileClassOverride ??
    (compactMobile
      ? "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
      : "");
  const buttonSizeClass = [buttonMobileClass, buttonDesktopClass]
    .filter(Boolean)
    .join(" ");

  const stop = stopRowClick
    ? (e: React.MouseEvent) => e.stopPropagation()
    : undefined;

  if (isEditing) {
    return (
      <div
        className={rowClass}
        onClick={stop}
      >
        <button
          type="button"
          disabled={savePending}
          onClick={onSave}
          className={`${ADMIN_ACTION_SUCCESS} ${buttonGrow} ${buttonSizeClass}`}
        >
          {t("common.save")}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonSizeClass}`}
        >
          {t("common.cancel")}
        </button>
      </div>
    );
  }

  if (deleteOnly) {
    return (
      <div className={rowClass} onClick={stop}>
        <button
          type="button"
          onClick={onDelete}
          className={`${ADMIN_ACTION_DELETE_TEXT} ${buttonGrow} ${buttonSizeClass}`}
        >
          {t("common.delete")}
        </button>
      </div>
    );
  }

  if (editOnly) {
    return (
      <div className={adminTableActionsRowClass(false)} onClick={stop}>
        <button
          type="button"
          onClick={onEdit}
          className={ADMIN_ACTION_NEUTRAL}
        >
          {t("common.edit")}
        </button>
      </div>
    );
  }

  return (
    <div className={rowClass} onClick={stop}>
      <button
        type="button"
        onClick={onEdit}
        className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonSizeClass}`}
      >
        {t("common.edit")}
      </button>
      {extraActions.map((action) => (
        <button
          key={action.label}
          type="button"
          disabled={action.disabled}
          onClick={action.onClick}
          className={`${EXTRA_ACTION_VARIANT_CLASS[action.variant ?? "neutral"]} ${buttonGrow} ${buttonSizeClass} ${
            action.active
              ? "border-orange-300/55 text-orange-300 dark:text-orange-200"
              : ""
          }`}
        >
          {action.reserveLabel ? (
            // هر دو متن روی هم می‌نشینند؛ بلندترش عرض را ثابت نگه می‌دارد و
            // متن واقعی روی آن دیده می‌شود (تغییر وضعیت = بدون تغییر عرض)
            <span className="grid">
              <span className="invisible col-start-1 row-start-1" aria-hidden="true">
                {action.reserveLabel}
              </span>
              <span className="col-start-1 row-start-1">{action.label}</span>
            </span>
          ) : (
            action.label
          )}
        </button>
      ))}
      <button
        type="button"
        onClick={onDelete}
        className={`${ADMIN_ACTION_DELETE_TEXT} ${buttonGrow} ${buttonSizeClass}`}
      >
        {t("common.delete")}
      </button>
    </div>
  );
}
