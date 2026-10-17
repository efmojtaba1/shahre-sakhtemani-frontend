"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  startCameraScan,
  type ScanHandle,
} from "@/lib/barcode-detector";

interface AdminBarcodeScanModalProps {
  /** باز یا بسته بودن مودال اسکن */
  open: boolean;
  /** مقدار اسکن‌شده به این تابع پاس داده می‌شود */
  onScan: (value: string) => void;
  /** بستن مودال */
  onClose: () => void;
  /** پس از اسکن، دوربین برای اسکن محصول بعدی باز بماند */
  continuous?: boolean;
}

/**
 * مودال تمام‌صفحهٔ اسکن بارکد/QR با دوربین.
 *
 * این کامپوننت تمام منطق دوربین را در بر می‌گیرد: باز کردن استریم،
 * اتصال آن به یک عنصر `<video>` که داخل یک portal روی `document.body`
 * رندر می‌شود، اجرای حلقهٔ decode و توقف دوربین هنگام بستن.
 *
 * نکته مهم: عنصر `<video>` باید به DOM متصل باشد تا مرورگرهای موبایل
 * فریم‌ها را رندر کنند. به همین دلیل مودال از portal استفاده می‌کند
 * و دوربین فقط زمانی باز می‌شود که مودال واقعاً mount شده است.
 */
export function AdminBarcodeScanModal({ open, onScan, onClose, continuous = false }: AdminBarcodeScanModalProps) {
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanFrameRef = useRef<HTMLDivElement | null>(null);
  const scanHandleRef = useRef<ScanHandle | null>(null);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const releaseCamera = useCallback(() => {
    scanHandleRef.current?.stop();
    scanHandleRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const stopCameraScan = useCallback(() => {
    releaseCamera();
    onCloseRef.current();
  }, [releaseCamera]);

  // توقف دوربین در unmount
  useEffect(() => {
    setMounted(true);
    return () => {
      scanHandleRef.current?.stop();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // توقف استریم وقتی مودال از بیرون بسته می‌شود (open=false)
  useEffect(() => {
    if (open) return;
    scanHandleRef.current?.stop();
    scanHandleRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, [open]);

  // شروع حلقهٔ اسکن وقتی مودال باز شد
  useEffect(() => {
    if (!open) return;
    setCameraError(false);
    const video = videoRef.current;
    if (!video) return;

    let handle: ScanHandle | null = null;
    let cancelled = false;

    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        video.srcObject = stream;
        await video.play();

        handle = await startCameraScan(
          video,
          (value) => {
            if (!continuous) stopCameraScan();
            onScanRef.current(value);
          },
          undefined,
          {
            // فقط منطقهٔ قاب سفید وسط صفحه decode می‌شود تا بارکدهای
            // بالا/پایین در یک ستون از برچسب‌ها به اشتباه خوانده نشوند.
            getFrameEl: () => scanFrameRef.current,
            continuous,
          },
        );
        if (cancelled) {
          handle.stop();
          return;
        }
        scanHandleRef.current = handle;
      } catch {
        if (cancelled) return;
        releaseCamera();
        setCameraError(true);
      }
    })();

    return () => {
      cancelled = true;
      handle?.stop();
    };
  }, [continuous, open, releaseCamera, stopCameraScan]);

  if (!mounted || !open) return null;

  return createPortal(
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
          {...({ controls: false } as Record<string, unknown>)}
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
      </div>

      {/* قاب اسکن وسط تصویر */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          ref={scanFrameRef}
          className="h-56 w-72 max-w-[80vw] rounded-2xl border-2 border-white/90 shadow-[0_0_0_100vmax_rgba(0,0,0,0.45)]"
        />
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

      {cameraError ? (
        <p className="absolute bottom-16 left-1/2 z-10 w-[min(90vw,32rem)] -translate-x-1/2 rounded-lg bg-black/75 px-4 py-3 text-center font-dana text-sm text-white">
          {t("admin.barcodeScanCameraError")}
        </p>
      ) : null}
    </div>,
    document.body,
  );
}
