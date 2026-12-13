"use client";

import Link from "next/link";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
export type AdminSupplierListKind = "pending-requests" | "approved-partners";
import { useUpdateSupplierAccountActive } from "@/hooks/queries/use-admin-suppliers";
import {
  ADMIN_ACTION_NEUTRAL,
  adminActionGrowClass,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";

interface AdminSupplierTableActionsProps {
  supplierId: number;
  status: string;
  /** مسیر جزئیات — پیش‌فرض لیست درخواست‌ها */
  detailHref?: string;
  listKind?: AdminSupplierListKind;
  accountActive?: boolean;
  stopRowClick?: boolean;
  fillColumn?: boolean;
  /** ردیف عملیات در موبایل فشرده‌تر (بدون min-w-[11rem]) */
  compactMobile?: boolean;
  /** موبایل — چسباندن دکمه به لبه رینگ (justify-end) */
  mobileAlignEnd?: boolean;
  /** ویرایش اطلاعات همکار — فقط لیست همکاران این اکشن را می‌دهد */
  onEdit?: () => void;
}

const PARTNER_TOGGLE_SHELL_CLASS = `${ADMIN_USER_SECONDARY_ACTION_CLASS} inline-grid min-h-[38px] shrink-0 place-items-center disabled:cursor-not-allowed disabled:opacity-50`;

const PARTNER_DEACTIVATE_SHELL_CLASS = `${PARTNER_TOGGLE_SHELL_CLASS} hover:bg-orange-300/20 disabled:hover:bg-transparent`;

const PARTNER_ACTIVATE_SHELL_CLASS = `${PARTNER_TOGGLE_SHELL_CLASS} border-emerald-300/55 text-emerald-700 hover:border-emerald-400/65 hover:bg-emerald-300/15 hover:text-emerald-800 disabled:hover:bg-transparent dark:border-emerald-500/40 dark:text-emerald-300 dark:hover:border-emerald-400/50 dark:hover:bg-emerald-500/10 dark:hover:text-emerald-200`;

export function AdminSupplierTableActions({
  supplierId,
  status,
  detailHref = `/admin/suppliers/${supplierId}`,
  listKind = "pending-requests",
  accountActive = true,
  stopRowClick = false,
  fillColumn = false,
  compactMobile = false,
  mobileAlignEnd = false,
  onEdit,
}: AdminSupplierTableActionsProps) {
  const { t } = useLocale();
  const updateAccount = useUpdateSupplierAccountActive();
  const isPartnersListDesktopCenter =
    fillColumn && listKind === "approved-partners";
  const buttonGrow = isPartnersListDesktopCenter
    ? "admin-action-btn--shrink"
    : fillColumn && compactMobile
      ? "lg:admin-action-btn--grow max-lg:admin-action-btn--shrink"
      : adminActionGrowClass(fillColumn);
  const buttonMobileClass = compactMobile
    ? "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
    : "";
  const partnerToggleMobileClass = compactMobile
    ? "max-lg:min-h-0 max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight"
    : "";
  const rowClass = isPartnersListDesktopCenter
    ? "flex w-full min-w-0 flex-nowrap items-center justify-center gap-1.5 max-lg:gap-1"
    : mobileAlignEnd && compactMobile
      ? "flex w-full flex-wrap items-center justify-center gap-2 max-lg:justify-end max-lg:gap-1.5"
      : adminTableActionsRowClass(fillColumn, compactMobile);

  if (status === "approved" && listKind === "approved-partners") {
    return (
      <div
        className={rowClass}
        onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
      >
        <Link
          href={detailHref}
          onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {t("common.view")}
        </Link>
        {onEdit && (
          <button
            type="button"
            onClick={(e) => {
              if (stopRowClick) e.stopPropagation();
              onEdit();
            }}
            className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass} gap-1`}
          >
            {/* آیکون ویرایش مثل دکمهٔ ویرایش فرم کاربران */}
            <Icon
              name="pencil-square"
              className="h-4 w-4 shrink-0 max-lg:h-3.5 max-lg:w-3.5"
            />
            {t("common.edit")}
          </button>
        )}
        <button
          type="button"
          disabled={updateAccount.isPending}
          onClick={(e) => {
            if (stopRowClick) e.stopPropagation();
            updateAccount.mutate({
              id: supplierId,
              active: !accountActive,
            });
          }}
          className={`${
            accountActive ? PARTNER_DEACTIVATE_SHELL_CLASS : PARTNER_ACTIVATE_SHELL_CLASS
          } ${partnerToggleMobileClass}`}
        >
          <span
            className={`col-start-1 row-start-1 whitespace-nowrap ${
              accountActive ? "" : "invisible"
            }`}
            aria-hidden={!accountActive}
          >
            {t("admin.userAction.deactivate")}
          </span>
          <span
            className={`col-start-1 row-start-1 whitespace-nowrap ${
              accountActive ? "invisible" : ""
            }`}
            aria-hidden={accountActive}
          >
            {t("admin.userAction.activate")}
          </span>
        </button>
      </div>
    );
  }

  if (status === "approved") {
    return (
      <div
        className={rowClass}
        onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
      >
        <Link
          href={detailHref}
          onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {t("common.view")}
        </Link>
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div
        className={rowClass}
        onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
      >
        <Link
          href={detailHref}
          onClick={stopRowClick ? (e) => e.stopPropagation() : undefined}
          className={`${ADMIN_ACTION_NEUTRAL} ${buttonGrow} ${buttonMobileClass}`}
        >
          {t("common.view")}
        </Link>
      </div>
    );
  }

  return (
    <span
      className={
        fillColumn
          ? "block w-full text-center text-sm font-dana text-gray-400"
          : "text-gray-400"
      }
    >
      —
    </span>
  );
}
