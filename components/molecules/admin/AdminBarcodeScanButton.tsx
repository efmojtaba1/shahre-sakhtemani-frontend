"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/providers/LocaleProvider";
import { isBarcodeDetectorSupported, scanBarcodeFromCamera } from "@/lib/barcode-detector";

interface AdminBarcodeScanButtonProps {
  /** مقدار اسکن‌شده به این تابع پاس داده می‌شود */
  onScan: (value: string) => void;
  /** کلاس اضافه روی دکمه */
  className?: string;
  /** اندازه دکمه: lg برای کنار نوار جستجو (h-12)، md داخل نوار */
  size?: "md" | "lg";
}

/**
 * دکمه اسکن بارکد/QR با دوربین — از BarcodeDetector API مرورگر استفاده می‌کند.
 *
 * مرورگر باید BarcodeDetector را پشتیبانی کند (Chrome/Edge).
 * مرورگرهای بدون پشتیبانی: دکمه پیام اخطار نشان می‌دهد.
 */
export function AdminBarcodeScanButton({
  onScan,
  className = "",
  size = "md",
}: AdminBarcodeScanButtonProps) {
  const { t } = useLocale();
  const [scanning, setScanning] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCameraScan = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  // توقف دوربین در unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  async function handleScan() {
    if (scanning) {
      stopCameraScan();
      return;
    }

    if (!isBarcodeDetectorSupported()) {
      setUnsupported(true);
      setTimeout(() => setUnsupported(false), 3000);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);

      const video = document.createElement("video");
      video.srcObject = stream;
      await video.play();

      const controller = new AbortController();
      const code = await scanBarcodeFromCamera(video, controller.signal);

      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setScanning(false);

      if (code) onScan(code);
    } catch {
      stopCameraScan();
      setUnsupported(true);
      setTimeout(() => setUnsupported(false), 3000);
    }
  }

  const sizeClass =
    size === "lg"
      ? "h-12 w-12 rounded-2xl border border-gray-200/80 bg-white/95 shadow-sm shadow-black/5 hover:bg-orange-100 dark:border-white/10 dark:bg-zinc-800/95 dark:hover:bg-orange-500/15"
      : "h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-white/10";

  return (
    <button
      type="button"
      onClick={handleScan}
      disabled={scanning}
      title={
        unsupported
          ? t("admin.barcodeScanUnsupported")
          : scanning
            ? t("admin.barcodeScanScanning")
            : t("admin.barcodeScanTitle")
      }
      aria-label={t("admin.barcodeScanTitle")}
      className={`relative flex shrink-0 items-center justify-center text-gray-400 transition-colors hover:text-orange-500 disabled:cursor-wait disabled:text-orange-500 dark:text-gray-300 dark:hover:text-orange-300 ${sizeClass} ${className}`.trim()}
    >
      {scanning ? (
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
  );
}
