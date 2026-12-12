"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
  /**
   * پنل اختیاری زیر ناحیهٔ دوربین (مثلاً لیست زندهٔ سبد در فروش حضوری).
   * آرگومان close مودال را می‌بندد. بدون این prop، دوربین تمام‌صفحه می‌ماند.
   */
  belowPanel?: (close: () => void) => ReactNode;
  /**
   * محتوای انتهای هدر (سمت چپ) — اگر داده شود به‌جای دکمهٔ ضربدر رندر می‌شود
   * (مثلاً بج تعداد اقلام اسکن‌شده در فروش حضوری که بستن با «پایان اسکن» است).
   */
  headerEnd?: ReactNode;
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
export function AdminBarcodeScanModal({
  open,
  onScan,
  onClose,
  continuous = false,
  belowPanel,
  headerEnd,
}: AdminBarcodeScanModalProps) {
  const { t } = useLocale();
  const [mounted, setMounted] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<"success" | "error" | null>(null);
  /** درخواست بستن از پنل پایین — در effect اجرا می‌شود تا خواندن ref در رندر رخ ندهد */
  const [panelCloseRequested, setPanelCloseRequested] = useState(false);

  // ریست وضعیت اسکن در هر شروعِ دوبارهٔ دوربین — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevContinuous, setPrevContinuous] = useState(continuous);
  if (open !== prevOpen || continuous !== prevContinuous) {
    setPrevOpen(open);
    setPrevContinuous(continuous);
    if (open) {
      setCameraError(false);
      setScanFeedback(null);
      setPanelCloseRequested(false);
    }
  }

  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanFrameRef = useRef<HTMLDivElement | null>(null);
  const scanHandleRef = useRef<ScanHandle | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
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

  const playFeedbackTone = useCallback((kind: "success" | "error") => {
    try {
      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) return;
      const context = audioContextRef.current ?? new AudioContextConstructor();
      audioContextRef.current = context;
      if (context.state === "suspended") void context.resume();
      const now = context.currentTime;
      const frequencies = kind === "success" ? [880, 1174] : [260, 196];
      frequencies.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = now + index * (kind === "success" ? 0.09 : 0.13);
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.16, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.13);
      });
    } catch {
      // صدای بازخورد در صورت محدودیت مرورگر اختیاری است.
    }
  }, []);

  const showScanFeedback = useCallback((kind: "success" | "error") => {
    setScanFeedback(kind);
    playFeedbackTone(kind);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setScanFeedback(null);
      feedbackTimerRef.current = null;
    }, 900);
  }, [playFeedbackTone]);

  const clearFeedbackTimers = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const scheduleUnsuccessfulScanFeedback = useCallback(() => {
    if (!continuous) return;
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
    }
    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      showScanFeedback("error");
    }, 3000);
  }, [continuous, showScanFeedback]);

  const releaseCamera = useCallback(() => {
    clearFeedbackTimers();
    scanHandleRef.current?.stop();
    scanHandleRef.current = null;
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, [clearFeedbackTimers]);

  const stopCameraScan = useCallback(() => {
    releaseCamera();
    onCloseRef.current();
  }, [releaseCamera]);

  // درخواست بستنِ پنل پایین — در effect اجرا می‌شود (خواندن ref در رندر ممنوع).
  // ریست فلگ در بلوک adjust رندرِ هنگام open شدن انجام می‌شود.
  useEffect(() => {
    if (!panelCloseRequested) return;
    stopCameraScan();
  }, [panelCloseRequested, stopCameraScan]);

  // توقف دوربین در unmount
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mounted فقط پس از mount/hydrate قابل تنظیم است؛ portal به document.body در SSR رندر نمی‌شود
    setMounted(true);
    return () => {
      scanHandleRef.current?.stop();
      clearFeedbackTimers();
      if (audioContextRef.current) {
        void audioContextRef.current.close();
        audioContextRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [clearFeedbackTimers]);

  // توقف استریم وقتی مودال از بیرون بسته می‌شود (open=false)
  useEffect(() => {
    if (open) return;
    scanHandleRef.current?.stop();
    scanHandleRef.current = null;
    releaseCamera();
  }, [open, releaseCamera]);

  // شروع حلقهٔ اسکن وقتی مودال باز شد
  useEffect(() => {
    if (!open) return;
    clearFeedbackTimers();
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
            clearFeedbackTimers();
            showScanFeedback("success");
            if (continuous) scheduleUnsuccessfulScanFeedback();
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
        scheduleUnsuccessfulScanFeedback();
      } catch {
        if (cancelled) return;
        releaseCamera();
        setCameraError(true);
        showScanFeedback("error");
      }
    })();

    return () => {
      cancelled = true;
      handle?.stop();
    };
  }, [
    clearFeedbackTimers,
    scheduleUnsuccessfulScanFeedback,
    showScanFeedback,
    continuous,
    open,
    releaseCamera,
    stopCameraScan,
  ]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex flex-col bg-black/80 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t("admin.barcodeScanTitle")}
    >
      {/* ناحیهٔ دوربین — بدون پنل پایین کل صفحه را می‌پوشاند؛ با پنل، بخش بالایی */}
      <div className="relative flex flex-1 flex-col overflow-hidden bg-black">
        {/* محیط دوربین — تصویر دوربین کل ناحیه را می‌پوشاند */}
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          playsInline
          muted
          {...({ controls: false } as Record<string, unknown>)}
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
        {/* قاب اسکن — موبایل: دقیقا از زیر جای نوار بالایی پنل مدیریت (top-14) شروع می‌شود؛
            دسکتاپ: وسط ناحیهٔ دوربین. این بلاک فرزندِ جریانِ ناحیهٔ دوربین است تا ارتفاع
            طبیعی‌اش (قاب + راهنما + ۲۴px فاصله) کفِ ناحیهٔ دوربین باشد؛ پنل اقلام اسکن‌شده
            با رشد اقلام تا همین حد بزرگ می‌شود و بعد از آن لیست اسکرول می‌خورد.
            تیک/ضربدر بازخورد داخل لنگر قاب رندر می‌شود تا همیشه وسط کادر بافتد. */}
        <div className="pointer-events-none flex flex-col items-center pt-14 pb-6 lg:flex-1 lg:justify-center lg:pt-0">
            <div className="relative">
              <div
                ref={scanFrameRef}
                className="relative h-28 w-[82vw] max-w-[24rem] overflow-hidden rounded-2xl border-2 border-white/90 shadow-[0_0_0_100vmax_rgba(0,0,0,0.45)] sm:h-32 lg:h-40 lg:w-72"
              >
                {/* خط قرمز انیمیشنی اسکنر */}
                <div className="absolute inset-x-3 h-0.5 rounded-full bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.85)] animate-[admin-scanline_2.4s_ease-in-out_infinite]" />
              </div>
              {scanFeedback && (
                <div className="absolute inset-0 z-20 flex items-center justify-center" aria-live="polite">
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-full text-white shadow-xl ring-4 ring-white/30 ${
                      scanFeedback === "success" ? "bg-emerald-500" : "bg-red-600"
                    }`}
                    role="status"
                    aria-label={scanFeedback === "success" ? "اسکن موفق" : "اسکن ناموفق"}
                  >
                    {scanFeedback === "success" ? (
                      <svg className="h-11 w-11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                        <path d="m5 12 4 4L19 6" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : (
                      <svg className="h-11 w-11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden>
                        <path d="m7 7 10 10M17 7 7 17" strokeLinecap="round" />
                      </svg>
                    )}
                  </div>
                </div>
              )}
            </div>
            {/* راهنما — دقیقا زیر لبهٔ پایینی قاب اسکن؛ فاصلهٔ ۲۴px بعد از آن (pb-6 ریشهٔ همین بلاک) کف رشد پنل اقلام است */}
            <p className="pt-2.5 text-center font-dana text-xs text-white/80">
              {t("admin.barcodeScanHint")}
            </p>
        </div>

        {/* هدر: عنوان + بج تعداد (فروش حضوری) یا دکمهٔ بستن */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-4 pb-8 pt-[calc(env(safe-area-inset-top)+1rem)]">
          <p className="font-dana-demibold text-sm text-white">
            {t("admin.barcodeScanScanning")}
          </p>
          {headerEnd ?? (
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
          )}
        </div>

        {cameraError ? (
          <p className="absolute bottom-16 left-1/2 z-10 w-[min(90vw,32rem)] -translate-x-1/2 rounded-lg bg-black/75 px-4 py-3 text-center font-dana text-sm text-white">
            {t("admin.barcodeScanCameraError")}
          </p>
        ) : null}
      </div>

      {/* پنل اختیاری زیر دوربین — مثلاً لیست زندهٔ سبد در فروش حضوری تا کاربر
          همزمان با اسکن، محصولات اضافه‌شده را ببیند. close مودال را می‌بندد.
          ارتفاعش با محتوا رشد می‌کند تا کف طبیعی ناحیهٔ دوربین (۲۴px زیر متن
          راهنما) و بعد از آن لیست اسکرول می‌خورد — بدون سقف درصدی ثابت. */}
      {belowPanel ? (
        <div className="relative z-10 flex min-h-0 flex-col overflow-hidden bg-zinc-950/95 backdrop-blur-sm">
          {belowPanel(() => setPanelCloseRequested(true))}
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
