"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_ACTION_DANGER } from "@/lib/admin-action-button-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";

interface AdminSupplierRejectModalProps {
  open: boolean;
  supplierName?: string;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

/**
 * پیشنهادهای دلیل رد درخواست همکاری.
 * با datalist هم از لیست بازشونده قابل انتخاب‌اند و هم قابل تایپ دستی.
 */
const REASON_OPTION_KEYS = [
  "documents",
  "identity",
  "contact",
  "license",
  "duplicate",
] as const;

const REASON_LIST_ID = "admin-supplier-reject-reasons";

/**
 * مودال دلیل رد درخواست همکاری — قبل از ارسال reject باز می‌شود
 */
export function AdminSupplierRejectModal({
  open,
  supplierName,
  isPending = false,
  onClose,
  onConfirm,
}: AdminSupplierRejectModalProps) {
  const { t } = useLocale();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  // ریست فیلد با هر بار باز شدن مودال — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setReason("");
      setError("");
    }
  }

  // Escape برای بستن + قفل اسکرول بدنه (مثل مودال پیش‌نمایش مدرک)
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, isPending, onClose]);

  if (!open) return null;

  function handleConfirm() {
    const value = reason.trim();
    if (!value) {
      setError(t("admin.supplierRejectReasonRequired"));
      return;
    }
    setError("");
    onConfirm(value);
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.supplierRejectTitle")}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px]"
        aria-label={t("common.close")}
        onClick={() => {
          if (!isPending) onClose();
        }}
      />
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3 className="min-w-0 truncate font-dana-demibold text-sm text-zinc-700 dark:text-white">
            {t("admin.supplierRejectTitle")}
          </h3>
        </div>

        <div className="space-y-3 px-4 py-4">
          {supplierName && (
            <p className="font-dana text-sm text-zinc-600 dark:text-zinc-300">
              {t("admin.supplierRejectFor")}:{" "}
              <span className="font-dana-demibold text-zinc-700 dark:text-white">
                {supplierName}
              </span>
            </p>
          )}

          <Input
            label={t("admin.supplierRejectReasonLabel")}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (error) setError("");
            }}
            placeholder={t("admin.supplierRejectReasonPlaceholder")}
            list={REASON_LIST_ID}
            maxLength={500}
            error={error || undefined}
            autoFocus
            enterAdvancesFocus={false}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleConfirm();
              }
            }}
          />
          <datalist id={REASON_LIST_ID}>
            {REASON_OPTION_KEYS.map((key) => (
              <option
                key={key}
                value={t(`admin.supplierRejectReasons.${key}`)}
              />
            ))}
          </datalist>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              className={ADMIN_USER_SECONDARY_ACTION_CLASS}
              onClick={onClose}
              disabled={isPending}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className={`${ADMIN_ACTION_DANGER} min-h-[38px] justify-center disabled:cursor-not-allowed disabled:opacity-50`}
              onClick={handleConfirm}
              disabled={isPending}
            >
              {t("admin.rejectSupplierRequest")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
