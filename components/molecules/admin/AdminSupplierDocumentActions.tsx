"use client";

import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";

export interface SupplierDocumentItem {
  label: string;
  url: string;
}

interface AdminSupplierDocumentActionsProps {
  doc?: SupplierDocumentItem;
  className?: string;
  /** مشاهده داخل همان فرم — در صورت تعریف، لینک تب جدید باز نمی‌شود */
  onView?: (doc: SupplierDocumentItem) => void;
  /**
   * برچسب مدرک برای حالتی که فایلی آپلود نشده است.
   * در صورت تعریف، جای «—» دو دکمهٔ غیرفعال (مشاهده/دانلود) نمایش داده می‌شود
   * تا جای دکمه‌ها همیشه در پایین فرم ثابت بماند.
   */
  fallbackLabel?: string;
}

/**
 * دانلود و مشاهده مدرک درخواست همکاری
 */
export function AdminSupplierDocumentActions({
  doc,
  className = "",
  onView,
  fallbackLabel,
}: AdminSupplierDocumentActionsProps) {
  const { t } = useLocale();

  if (!doc?.url) {
    if (!fallbackLabel) {
      return (
        <div
          className={`rounded-xl border border-gray-200/80 px-3 py-2 text-center text-sm font-dana text-gray-400 dark:border-white/10 ${className}`}
        >
          —
        </div>
      );
    }
    const disabledViewLabel = `${t("common.view")} ${fallbackLabel}`;
    const disabledDownloadLabel = `${t("admin.downloadDoc")} ${fallbackLabel}`;
    return (
      <div className={`grid grid-cols-2 gap-2 ${className}`.trim()}>
        <button type="button" disabled className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}>
          {disabledViewLabel}
        </button>
        <button type="button" disabled className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}>
          {disabledDownloadLabel}
        </button>
      </div>
    );
  }

  const viewLabel = `${t("common.view")} ${doc.label}`;
  const downloadLabel = `${t("admin.downloadDoc")} ${doc.label}`;

  return (
    <div className={`grid grid-cols-2 gap-2 ${className}`.trim()}>
      {onView ? (
        <button
          type="button"
          onClick={() => onView(doc)}
          className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
        >
          {viewLabel}
        </button>
      ) : (
        <a
          href={doc.url}
          target="_blank"
          rel="noopener noreferrer"
          className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
        >
          {viewLabel}
        </a>
      )}
      <a
        href={doc.url}
        download
        className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
      >
        {downloadLabel}
      </a>
    </div>
  );
}
