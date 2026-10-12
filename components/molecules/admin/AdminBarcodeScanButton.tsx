"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/components/providers/LocaleProvider";
import { isBarcodeDetectorSupported, detectOneFrame } from "@/lib/barcode-detector";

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
 *
 * نکته مهم: حلقهٔ اسکن داخل یک مودال تمام‌صفحه با `<video>` نمایش‌داده‌شده
 * اجرا می‌شود. اگر ویدیو به DOM متصل نباشد، در مرورگرهای موبایل مقداری
 * رندر نمی‌شود (readStatus روی 0 می‌ماند) و هیچ بارکی خوانده نمی‌شود.
 */
export function AdminBarcodeScanButton({
  onScan,
  className = "",
  size = "md",
}: AdminBarcodeScanButtonProps) {
  const { t } = useLocale();
  const [scanning, setScanning] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const onScanRef = useRef(onScan);

  // نگه‌داری آخرین onScan بدون باز کردن مجدد دوربین
  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const stopCameraScan = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setScanning(false);
    setDebugInfo(null);
  }, []);

  // توقف دوربین در unmount
  useEffect(() => {
    setMounted(true);
    return () => {
      abortRef.current?.abort();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // شروع حلقهٔ اسکن وقتی ویدیو به DOM متصل شد
  useEffect(() => {
    if (!scanning) return;
    const video = videoRef.current;
    if (!video) return;

    const controller = new AbortController();
    abortRef.current = controller;
    let closed = false;
    let attempts = 0;

    (async () => {
      try {
        await video.play();
        while (!closed && !controller.signal.aborted) {
          const code = await detectOneFrame(video);
          if (closed) return;
          attempts += 1;
          setDebugInfo(
            `w=${video.videoWidth}x h=${video.videoHeight} rs=${video.readyState} attempts=${attempts}`,
          );
          if (code) {
            stopCameraScan();
            onScanRef.current(code);
            return;
          }
        }
      } catch {
        if (closed) return;
        stopCameraScan();
        setUnsupported(true);
        setTimeout(() => setUnsupported(false), 3000);
      }
    })();

    return () => {
      closed = true;
      controller.abort();
    };
  }, [scanning, stopCameraScan]);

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

      // اتصال استریم به عنصر <video> که در مودال رندر می‌شود.
      // این کار باید بعد از setScanning انجام شود تا effect بالا متصل
      // گردن و حلقهٔ detect شروع به کار کند.
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          const video = videoRef.current;
          if (video) {
            video.srcObject = stream;
            void video.play().catch(() => undefined);
          }
          resolve();
        });
      });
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
    <>
      <button
        type="button"
        onClick={handleScan}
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

      {mounted && scanning
        ? createPortal(
            <div
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80"
              role="dialog"
              aria-modal="true"
              aria-label={t("admin.barcodeScanTitle")}
            >
              {/* محیط دوربین — تصویر دوربین کل صفحه را می‌پوشاند */}
              <div className="absolute inset-0 overflow-hidden bg-black">
                <video
                  ref={videoRef}
                  className="h-full w-full object-cover"
                  autoPlay
                  playsInline
                  muted
                  // جلوگیری از خطای مرورگر برای اکستنشن‌ها/خواننده‌های صفحه
                  {...({ controls: false } as Record<string, unknown>)}
                />
                {/* لایهٔ تیرهٔ اطراف قاب اسکن برای خوانایی بهتر */}
                <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
              </div>

              {/* قاب اسکن وسط تصویر */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-56 w-72 max-w-[80vw] rounded-2xl border-2 border-white/90 shadow-[0_0_0_100vmax_rgba(0,0,0,0.45)]" />
              </div>

              {/* هدر: عنوان و دکمهٔ بستن */}
              <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 pb-8 pt-[calc(env(safe-area-inset-top)+1rem)]">
                <p className="font-dana-demibold text-sm text-white">
                  {t("admin.barcodeScanScanning")}
                </p>
                <button
                  type="button"
                  onClick={stopCameraScan}
                  aria-label={t("common.close")}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25"
                >
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18 18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* راهنمای پایین صفحه */}
              <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-8 text-center font-dana text-xs text-white/80">
                {t("admin.barcodeScanHint")}
              </p>

              {/* دیباگ موقت: اندازه ویدیو و تعداد تلاش‌ها */}
              {debugInfo ? (
                <p className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 rounded bg-black/70 px-2 py-1 font-mono text-[10px] text-white/90">
                  {debugInfo}
                </p>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
