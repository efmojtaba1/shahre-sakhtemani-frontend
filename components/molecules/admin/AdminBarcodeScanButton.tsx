"use client";

import { useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import { AdminBarcodeScanModal } from "@/components/molecules/admin/AdminBarcodeScanModal";
import { isCameraScanSupported } from "@/lib/barcode-detector";
import { useLocale } from "@/components/providers/LocaleProvider";

interface AdminBarcodeScanButtonProps {
  /** مقدار اسکن‌شده به این تابع پاس داده می‌شود */
  onScan: (value: string) => void;
  /** کلاس اضافه روی دکمه */
  className?: string;
  /** اندازه دکمه: lg برای کنار نوار جستجو (h-12)، md داخل نوار */
  size?: "md" | "lg";
  /** پس از اسکن، دوربین برای اسکن بعدی باز بماند */
  continuous?: boolean;
  /**
   * پنل اختیاری زیر ناحیهٔ دوربین در مودال اسکن (مثلاً سبد زندهٔ فروش حضوری).
   * آرگومان close مودال را می‌بندد.
   */
  scanPanel?: (close: () => void) => ReactNode;
  /** محتوای انتهای هدر مودال — اگر داده شود به‌جای دکمهٔ ضربدر رندر می‌شود. */
  headerEnd?: ReactNode;
}

/**
 * دکمه اسکن بارکد/QR با دوربین.
 *
 * کل منطق دوربین در `AdminBarcodeScanModal` قرار دارد — این دکمه فقط
 * مودال را باز می‌کند. دوربین در داخل یک portal تمام‌صفحه باز می‌شود
 * تا مرورگرهای موبایل فریم‌ها را به درستی رندر کنند.
 */
export function AdminBarcodeScanButton({
  onScan,
  className = "",
  size = "md",
  continuous = false,
  scanPanel,
  headerEnd,
}: AdminBarcodeScanButtonProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);

  function handleScan() {
    if (!isCameraScanSupported()) {
      toast.error(t("admin.barcodeScanUnsupported"));
      return;
    }
    setOpen(true);
  }

  const sizeClass =
    size === "lg"
      ? "h-12 w-12 rounded-2xl border border-gray-200/80 bg-white/95 shadow-sm shadow-black/5 hover:bg-orange-100 dark:border-white/10 dark:bg-zinc-800/95 dark:hover:bg-orange-500/15"
      : "h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10";

  return (
    <>
      <button
        type="button"
        onClick={handleScan}
        title={open ? t("admin.barcodeScanScanning") : t("admin.barcodeScanTitle")}
        aria-label={t("admin.barcodeScanTitle")}
        className={`relative flex shrink-0 items-center justify-center text-gray-400 transition-colors hover:text-orange-500 disabled:cursor-wait disabled:text-orange-500 dark:text-gray-300 dark:hover:text-orange-300 ${sizeClass} ${className}`.trim()}
      >
        {open ? (
          // spinner
          <svg
            className="h-4 w-4 animate-spin"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="3"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          // barcode-scan icon
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.5 8.5V6.5A1.5 1.5 0 0 1 5 5h2M20.5 8.5V6.5A1.5 1.5 0 0 0 19 5h-2M3.5 15.5v2A1.5 1.5 0 0 0 5 19h2M20.5 15.5v2a1.5 1.5 0 0 1-1.5 1.5h-2M7 9v6M10.5 9v6M14 9v6M17 9v6"
            />
          </svg>
        )}
      </button>

      <AdminBarcodeScanModal
        open={open}
        onScan={(value) => {
          if (!continuous) setOpen(false);
          onScan(value);
        }}
        onClose={() => setOpen(false)}
        continuous={continuous}
        belowPanel={scanPanel}
        headerEnd={headerEnd}
      />
    </>
  );
}
