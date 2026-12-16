"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import { useUpdateDiscountCode } from "@/hooks/queries/use-admin-discount-codes";
import {
  ADMIN_ACTION_DELETE_TEXT,
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
  ADMIN_ACTION_WARNING,
  adminActionGrowClass,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";

interface AdminDiscountCodeTableActionsProps {
  id: number;
  isActive: boolean;
  onDelete: () => void;
  /** ویرایش کد تخفیف در همان Overlay فرم */
  onEdit?: () => void;
  stopRowClick?: boolean;
  fillColumn?: boolean;
  compactMobile?: boolean;
  buttonMobileClass?: string;
}

export function AdminDiscountCodeTableActions({
  id,
  isActive,
  onDelete,
  onEdit,
  stopRowClick = false,
  fillColumn = false,
  compactMobile = false,
  buttonMobileClass: buttonMobileClassOverride,
}: AdminDiscountCodeTableActionsProps) {
  const { t } = useLocale();
  const update = useUpdateDiscountCode();
  const buttonGrow = adminActionGrowClass(fillColumn);
  // دکمه‌ها طبیعی می‌مانند و ردیف وسط‌چین است؛ عرض ستون درصدی از فرم است.
  const rowClass = adminTableActionsRowClass(fillColumn, compactMobile);
  const buttonMobileClass =
    buttonMobileClassOverride ??
    (compactMobile
      ? "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
      : "");
  const buttonSizeClass = buttonMobileClass;

  const stop = stopRowClick
    ? (e: React.MouseEvent) => e.stopPropagation()
    : undefined;

  return (
    <div className={rowClass} onClick={stop}>
      {onEdit && (
        <button
          type="button"
          onClick={(e) => {
            if (stopRowClick) e.stopPropagation();
            onEdit();
          }}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonSizeClass}`}
        >
          {t("common.edit")}
        </button>
      )}
      <button
        type="button"
        disabled={update.isPending}
        onClick={(e) => {
          if (stopRowClick) e.stopPropagation();
          update.mutate({ id, is_active: !isActive });
        }}
        className={`${
          isActive ? ADMIN_ACTION_WARNING : ADMIN_ACTION_SUCCESS
        } inline-grid min-w-0 place-items-center whitespace-nowrap text-center ${fillColumn ? "w-full" : ""} ${buttonGrow} ${buttonSizeClass}`}
      >
        {/* هر دو متن رزرو می شوند تا با تغییر وضعیت عرض دکمه تغییر نکند */}
        <span className="invisible col-start-1 row-start-1" aria-hidden="true">
          {t("admin.discountCode.deactivateAction")}
        </span>
        <span className="invisible col-start-1 row-start-1" aria-hidden="true">
          {t("admin.discountCode.activateAction")}
        </span>
        <span className="col-start-1 row-start-1">
          {isActive
            ? t("admin.discountCode.deactivateAction")
            : t("admin.discountCode.activateAction")}
        </span>
      </button>
      <button
        type="button"
        onClick={(e) => {
          if (stopRowClick) e.stopPropagation();
          onDelete();
        }}
        className={`${ADMIN_ACTION_DELETE_TEXT} ${buttonGrow} ${buttonSizeClass}`}
      >
        {t("common.delete")}
      </button>
    </div>
  );
}
