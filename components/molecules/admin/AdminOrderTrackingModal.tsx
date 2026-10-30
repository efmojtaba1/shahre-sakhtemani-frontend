"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminBarcodeScanButton } from "@/components/molecules/admin/AdminBarcodeScanButton";
import { AdminBarcodeScanModal } from "@/components/molecules/admin/AdminBarcodeScanModal";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

const SUBMIT_CLASS =
  "inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-xl bg-orange-300 px-4 py-2 text-sm font-dana-medium text-zinc-800 transition-all hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-900";

interface AdminOrderTrackingModalProps {
  open: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (trackingCode: string) => void;
}

export function AdminOrderTrackingModal({
  open,
  isSubmitting = false,
  onClose,
  onSubmit,
}: AdminOrderTrackingModalProps) {
  const { t } = useLocale();
  const [trackingCode, setTrackingCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const trackingInputId = "admin-order-tracking-code";

  // ریست هنگام باز شدن مجدد — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setTrackingCode("");
      setError(null);
      setScanOpen(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting) {
        if (scanOpen) {
          setScanOpen(false);
        } else {
          onClose();
        }
      }
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, isSubmitting, onClose, scanOpen]);

  useEffect(() => {
    if (!open || scanOpen || isSubmitting) return;
    const timer = window.setTimeout(() => {
      document.getElementById(trackingInputId)?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, scanOpen, isSubmitting, trackingInputId]);

  if (!open) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = trackingCode.trim();
    if (!trimmed) {
      setError(t("admin.trackingModal.required"));
      return;
    }
    setError(null);
    onSubmit(trimmed);
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-order-tracking-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label={t("common.close")}
        disabled={isSubmitting}
        onClick={() => {
          setScanOpen(false);
          onClose();
        }}
      />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3
            id="admin-order-tracking-title"
            className="font-dana-demibold text-sm text-zinc-700 dark:text-white"
          >
            {t("admin.trackingModal.title")}
          </h3>
          <button
            type="button"
            onClick={() => {
              setScanOpen(false);
              onClose();
            }}
            disabled={isSubmitting}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.close")}</span>
          </button>
        </div>
        <div className="flex flex-col gap-4 px-4 py-4">
          <p className="text-sm font-dana text-gray-500 dark:text-gray-400">
            {t("admin.trackingModal.description")}
          </p>

          <Input
            id={trackingInputId}
            label={t("admin.trackingCode")}
            value={trackingCode}
            onChange={(e) => {
              setTrackingCode(e.target.value);
              if (error) setError(null);
            }}
            dir="ltr"
            error={error ?? undefined}
            disabled={isSubmitting}
            autoComplete="off"
            spellCheck={false}
            autoFocus
            trailingSlot={
              <AdminBarcodeScanButton
                onScan={(code) => {
                  setTrackingCode(code);
                  onSubmit(code.trim());
                }}
              />
            }
          />
        </div>
        {!scanOpen ? (
          <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                setScanOpen(false);
                onClose();
              }}
              disabled={isSubmitting}
              className={ADMIN_SECONDARY_ACTION_CLASS}
            >
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={isSubmitting} className={SUBMIT_CLASS}>
              {isSubmitting ? t("common.loading") : t("common.confirm")}
            </button>
          </div>
        ) : null}
      </form>
      <AdminBarcodeScanModal
        open={scanOpen}
        onScan={(code) => {
          setScanOpen(false);
          setTrackingCode(code);
          onSubmit(code.trim());
        }}
        onClose={() => setScanOpen(false)}
      />
    </div>
  );
}
