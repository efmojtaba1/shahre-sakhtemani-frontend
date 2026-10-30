"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";

export interface AdminDocumentPreview {
  label: string;
  url: string;
}

interface AdminDocumentPreviewModalProps {
  doc: AdminDocumentPreview | null;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const SCALE_STEP = 0.25;

const ZOOM_ICON_BTN =
  "group flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-zinc-300/80 transition-all hover:border-orange-300/55 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-500/70 dark:hover:border-orange-300/25";

const ZOOM_ICON_CLASS =
  "h-5 w-5 text-zinc-500 transition-all group-hover:text-orange-400 dark:text-zinc-400 dark:group-hover:text-orange-100";

/**
 * پیش‌نمایش مدرک در مودال — با زوم و جابه‌جایی تصویر
 */
export function AdminDocumentPreviewModal({
  doc,
  onClose,
}: AdminDocumentPreviewModalProps) {
  const { t } = useLocale();
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // ریست زوم/جابه‌جایی با تغییر مدرک — الگوی تنظیم state در فاز رندر (جایگزین effect)
  const [prevDocUrl, setPrevDocUrl] = useState(doc?.url);
  if (doc?.url !== prevDocUrl) {
    setPrevDocUrl(doc?.url);
    if (doc) resetView();
  }

  useEffect(() => {
    if (!doc) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prev;
    };
  }, [doc, onClose]);

  function clampScale(value: number) {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
  }

  function applyZoom(delta: number) {
    setScale((prev) => {
      const next = clampScale(Math.round((prev + delta) * 100) / 100);
      if (next <= 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    const delta = e.deltaY < 0 ? SCALE_STEP : -SCALE_STEP;
    applyZoom(delta);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (scale <= 1) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setOffset({
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={doc.label}
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[min(90vh,52rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-white/10 dark:bg-zinc-800">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-white/10">
          <h3 className="min-w-0 truncate font-dana-demibold text-sm text-zinc-700 dark:text-white">
            {doc.label}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={ADMIN_USER_SECONDARY_ACTION_CLASS}
          >
            <AdminBackIcon />
            <span>{t("common.close")}</span>
          </button>
        </div>
        <div
          className={`relative flex min-h-0 flex-1 touch-none select-none items-center justify-center overflow-hidden bg-gray-50/80 p-4 dark:bg-zinc-900/40 ${
            scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"
          }`}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={() => (scale > 1 ? resetView() : applyZoom(SCALE_STEP * 2))}
        >
          <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
            <button
              type="button"
              className={ZOOM_ICON_BTN}
              aria-label={t("admin.documentPreview.zoomIn")}
              onClick={(e) => {
                e.stopPropagation();
                applyZoom(SCALE_STEP);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              disabled={scale >= MAX_SCALE}
            >
              <Icon name="magnifying-glass-plus" className={ZOOM_ICON_CLASS} />
            </button>
            <button
              type="button"
              className={ZOOM_ICON_BTN}
              aria-label={t("admin.documentPreview.zoomOut")}
              onClick={(e) => {
                e.stopPropagation();
                applyZoom(-SCALE_STEP);
              }}
              onPointerDown={(e) => e.stopPropagation()}
              disabled={scale <= MIN_SCALE}
            >
              <Icon name="magnifying-glass-minus" className={ZOOM_ICON_CLASS} />
            </button>
            <button
              type="button"
              className={ZOOM_ICON_BTN}
              aria-label={t("admin.documentPreview.zoomReset")}
              onClick={(e) => {
                e.stopPropagation();
                resetView();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              disabled={scale <= MIN_SCALE && offset.x === 0 && offset.y === 0}
            >
              <Icon name="arrow-path" className={ZOOM_ICON_CLASS} />
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={doc.url}
            alt={doc.label}
            draggable={false}
            className="max-h-[min(75vh,44rem)] max-w-full object-contain transition-transform duration-150 ease-out will-change-transform"
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
