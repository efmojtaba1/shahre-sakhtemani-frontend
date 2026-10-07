"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  isBarcodeDetectorSupported,
  scanBarcodeFromCamera,
} from "@/lib/barcode-detector";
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
  const [scanning, setScanning] = useState(false);
  const trackingInputId = "admin-order-tracking-code";
  const videoRef = useRef<HTMLVideoElement>(null);
  const scanAbortRef = useRef<AbortController | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!open) return;
    setTrackingCode("");
    setError(null);
    setScanning(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isSubmitting) {
        if (scanning) {
          stopCameraScan();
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
  }, [open, isSubmitting, onClose, scanning]);

  useEffect(() => {
    if (!open) {
      stopCameraScan();
    }
  }, [open]);

  useEffect(() => {
    return () => {
      stopCameraScan();
    };
  }, []);

  useEffect(() => {
    if (!open || scanning || isSubmitting) return;
    const timer = window.setTimeout(() => {
      document.getElementById(trackingInputId)?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, scanning, isSubmitting, trackingInputId]);

  function stopCameraScan() {
    scanAbortRef.current?.abort();
    scanAbortRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setScanning(false);
  }

  async function startCameraScan() {
    if (isSubmitting) return;
    setError(null);

    if (!isBarcodeDetectorSupported()) {
      setError(t("admin.trackingModal.barcodeUnsupported"));
      document.getElementById(trackingInputId)?.focus();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);

      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 0);
      });

      const video = videoRef.current;
      if (!video) throw new Error("video_unavailable");

      video.srcObject = stream;
      await video.play();

      const controller = new AbortController();
      scanAbortRef.current = controller;

      const code = await scanBarcodeFromCamera(video, controller.signal);
      stopCameraScan();
      setTrackingCode(code);
      onSubmit(code.trim());
    } catch (err) {
      stopCameraScan();
      if (err instanceof Error) {
        if (err.message === "BARCODE_UNSUPPORTED") {
          setError(t("admin.trackingModal.barcodeUnsupported"));
        } else if (
          err.name === "NotAllowedError" ||
          err.name === "PermissionDeniedError"
        ) {
          setError(t("admin.trackingModal.cameraDenied"));
        } else if (err.message !== "BARCODE_SCAN_ABORTED") {
          setError(t("admin.trackingModal.barcodeUnsupported"));
        }
      }
      document.getElementById(trackingInputId)?.focus();
    }
  }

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
          stopCameraScan();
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
              stopCameraScan();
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

          {scanning ? (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-black dark:border-white/10">
                <video
                  ref={videoRef}
                  className="aspect-[4/3] w-full object-cover"
                  playsInline
                  muted
                />
              </div>
              <p className="text-center text-xs font-dana text-gray-500 dark:text-gray-400">
                {t("admin.trackingModal.scanningHint")}
              </p>
              <button
                type="button"
                onClick={stopCameraScan}
                disabled={isSubmitting}
                className={`${ADMIN_SECONDARY_ACTION_CLASS} w-full justify-center`}
              >
                {t("admin.trackingModal.stopScan")}
              </button>
            </div>
          ) : (
            <>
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
                  isBarcodeDetectorSupported() ? (
                    <button
                      type="button"
                      onClick={() => void startCameraScan()}
                      disabled={isSubmitting}
                      aria-label={t("admin.trackingModal.scanBarcode")}
                      title={t("admin.trackingModal.scanBarcode")}
                      className="flex h-[38px] w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
                    >
                      <Icon
                        name="barcode-scanner"
                        className="h-5 w-5 shrink-0"
                      />
                    </button>
                  ) : null
                }
              />
              <button
                type="button"
                onClick={() => void startCameraScan()}
                disabled={isSubmitting}
                className={`${ADMIN_SECONDARY_ACTION_CLASS} w-full justify-center`}
              >
                {t("admin.trackingModal.scanBarcode")}
              </button>
            </>
          )}
        </div>
        {!scanning ? (
          <div className="flex shrink-0 justify-end gap-2 border-t border-gray-100 px-4 py-3 dark:border-white/10">
            <button
              type="button"
              onClick={() => {
                stopCameraScan();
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
    </div>
  );
}
