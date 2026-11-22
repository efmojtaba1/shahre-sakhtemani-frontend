"use client";

import { useCallback, useEffect } from "react";
import { Icon } from "@/components/atoms/Icon";

interface AdminImagePreviewModalProps {
  open: boolean;
  src: string | null;
  alt?: string;
  onClose: () => void;
}

/**
 * بزرگنمایی تصویر انتخاب‌شده در فرم محصول — کانتینر حداکثر ۹۲٪ نمای
 * صفحه و ارتفاع حداکثر ۸۵٪، تصویر با object-contain کامل دیده می‌شود.
 */
export function AdminImagePreviewModal({
  open,
  src,
  alt = "",
  onClose,
}: AdminImagePreviewModalProps) {
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (!open) return;
    document.addEventListener("keydown", handleKeyDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prev;
    };
  }, [open, handleKeyDown]);

  if (!open || !src) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="پیش‌نمایش تصویر"
    >
      <button
        type="button"
        aria-label="بستن پیش‌نمایش"
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
      />

      {/* کانتینر تصویر — حداکثر ۹۲٪ عرض و ۸۵٪ ارتفاع صفحه */}
      <div className="relative flex max-h-[85vh] max-w-[92vw] flex-col items-center justify-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="max-h-[calc(85vh-3.5rem)] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
        />

        <button
          type="button"
          onClick={onClose}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/90 text-zinc-700 shadow-lg transition-all hover:bg-white hover:text-zinc-900 dark:bg-zinc-800/90 dark:text-zinc-200 dark:hover:bg-zinc-700 dark:hover:text-white"
          aria-label="بستن"
        >
          <Icon name="x-mark" className="h-5 w-5 shrink-0" />
        </button>
      </div>
    </div>
  );
}
