"use client";

import type { ReactNode, RefObject } from "react";
import { Icon } from "@/components/atoms/Icon";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";

export interface PosMobileSubmitModalProps {
  open: boolean;
  onClose: () => void;
  /** ref شیت پایین‌آمده — مدیریت شیفت کیبورد در والد است */
  sheetRef: RefObject<HTMLDivElement | null>;
  /** جابه‌جایی شیت برای باز ماندن فیلد بالای کیبورد موبایل */
  keyboardShift: number;
  isProforma: boolean;
  sourceProformaId: number | null;
  issueInvoice: boolean;
  nationalCodeInput: ReactNode;
  saleTypeInner: ReactNode;
  paymentsEditor: ReactNode;
  summaryInner: ReactNode;
  submitting: boolean;
  onSubmit: () => void;
  t: (key: string) => string;
}

/** شیت پایین موبایل برای ثبت فاکتور: کد ملی/نوع فروش/پرداخت‌ها/جمع‌بندی */
export function PosMobileSubmitModal({
  open,
  onClose,
  sheetRef,
  keyboardShift,
  isProforma,
  sourceProformaId,
  issueInvoice,
  nationalCodeInput,
  saleTypeInner,
  paymentsEditor,
  summaryInner,
  submitting,
  onSubmit,
  t,
}: PosMobileSubmitModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/40 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        ref={sheetRef}
        className="max-h-[85vh] w-full overflow-y-auto rounded-t-3xl bg-white p-4 shadow-2xl dark:bg-zinc-900"
        style={
          keyboardShift
            ? {
                transform: `translateY(-${keyboardShift}px)`,
                maxHeight: `${Math.max(240, window.innerHeight - keyboardShift - 16)}px`,
              }
            : undefined
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-morabba-medium text-zinc-800 dark:text-white">
            {isProforma
              ? t("admin.posSubmitProforma")
              : sourceProformaId
                ? t("admin.posSubmitAsInvoice")
                : t("admin.posSubmit")}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Icon name="x-mark" className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-3">
          {/* رسمی: کد ملی اینجا وارد می‌شود؛ نوع فروش برای رسمی نمایش داده نمی‌شود */}
          {issueInvoice &&
            nationalCodeInput}
          {/* عادی: نوع فروش (نقدی/امانی) اینجا انتخاب می‌شود */}
          {!issueInvoice && !isProforma && (
            <div className="flex flex-col gap-1.5">{saleTypeInner}</div>
          )}
          {paymentsEditor}
          {/* جمع‌بندی — همان بلوک فرم، داخل مودال هم نمایش داده می‌شود */}
          <div className="border-t border-gray-100 pt-3 dark:border-white/10">
            {summaryInner}
          </div>
        </div>
        <button
          type="button"
          disabled={submitting}
          onClick={onSubmit}
          className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} mt-4 w-full justify-center font-dana-demibold`}
        >
          {submitting ? (
            t("admin.posSubmitting")
          ) : (
            <>
              {isProforma
                ? t("admin.posSubmitProforma")
                : sourceProformaId
                  ? t("admin.posSubmitAsInvoice")
                  : t("admin.posSubmit")}
              <Icon name="pos-terminal" viewBox="0 0 512 450" className="h-[18px] w-[21px] shrink-0" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
