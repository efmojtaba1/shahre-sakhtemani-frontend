"use client";

import { Icon } from "@/components/atoms/Icon";
import { AdminPrintIcon } from "@/components/atoms/icons/AdminPrintIcon";
import { CheckListIcon } from "@/components/atoms/icons/CheckListIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_PRINT_ICON_BTN_CLASS } from "@/lib/admin-list-export-styles";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

/** دکمه خروجی — در موبایل فقط آیکون */
const EXPORT_ACTION_BTN_CLASS = `${ADMIN_SECONDARY_ACTION_CLASS} max-lg:justify-center max-lg:px-2.5`;

interface AdminListExportActionsProps {
  disabled?: boolean;
  onPrint: () => void;
  onExportPdf: () => void;
  onExportExcel: () => void;
  printAriaLabel: string;
  /**
   * چاپ لیبل همه سفارشات — فقط در پنل سفارشات.
   * وقتی تعریف شود، آیکون پرینتر به جای «چاپ لیست» این تابع را
   * صدا می‌زند و چاپ لیست به آیکون queue-list منتقل می‌شود.
   */
  onPrintAllLabels?: () => void;
  printAllLabelsAriaLabel?: string;
  /** پرینت لیبل در حال اجراست — فقط آیکون پرینتر را غیرفعال می‌کند */
  printAllLabelsPending?: boolean;
}

/**
 * خروجی PDF، Excel و آیکون پرینتر — هم‌تراز با لیست محصولات
 *
 * در پنل سفارشات، آیکون پرینتر به «چاپ لیبل همه سفارشات» اختصاص می‌یابد
 * و چاپ لیست سفارشات با آیکون queue-list انجام می‌شود.
 */
export function AdminListExportActions({
  disabled = false,
  onPrint,
  onExportPdf,
  onExportExcel,
  printAriaLabel,
  onPrintAllLabels,
  printAllLabelsAriaLabel,
  printAllLabelsPending = false,
}: AdminListExportActionsProps) {
  const { t } = useLocale();

  const printLabelHandler = onPrintAllLabels ?? onPrint;
  const printLabelAria = onPrintAllLabels ? (printAllLabelsAriaLabel ?? printAriaLabel) : printAriaLabel;
  const printLabelDisabled = disabled || printAllLabelsPending;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-nowrap lg:[&>button]:!flex-nowrap">
      {onPrintAllLabels ? (
        <button
          type="button"
          onClick={onPrint}
          disabled={disabled}
          className={ADMIN_PRINT_ICON_BTN_CLASS}
          aria-label={printAriaLabel}
          title={printAriaLabel}
        >
          <CheckListIcon className="h-6 w-6" />
        </button>
      ) : null}
      <button
        type="button"
        onClick={printLabelHandler}
        disabled={printLabelDisabled}
        className={ADMIN_PRINT_ICON_BTN_CLASS}
        aria-label={printLabelAria}
        title={printLabelAria}
      >
        <AdminPrintIcon className="h-6 w-6" />
      </button>
      <button
        type="button"
        onClick={onExportPdf}
        disabled={disabled}
        className={EXPORT_ACTION_BTN_CLASS}
        aria-label={t("admin.exportProductsPdf")}
        title={t("admin.exportProductsPdf")}
      >
        <Icon name="document-text" className="h-4 w-4 shrink-0" />
        <span className="hidden lg:inline">{t("admin.exportProductsPdf")}</span>
      </button>
      <button
        type="button"
        onClick={onExportExcel}
        disabled={disabled}
        className={EXPORT_ACTION_BTN_CLASS}
        aria-label={t("admin.exportProductsExcel")}
        title={t("admin.exportProductsExcel")}
      >
        <Icon name="layout-list" className="h-4 w-4 shrink-0" />
        <span className="hidden lg:inline">{t("admin.exportProductsExcel")}</span>
      </button>
    </div>
  );
}
