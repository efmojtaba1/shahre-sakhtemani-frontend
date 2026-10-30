"use client";

import { useEffect, useState } from "react";

import { generateBarcodeDataUrl } from "@/lib/generate-barcode";

interface BarcodeImageProps {
  /** مقدار بارکد (مثلاً «۶۲۹۰۱۰۰۰۰۱۰۱۷») */
  value?: string | null;
  /** ارتفاع خطوط بارکد به پیکسل (پیش‌فرض ۳۲) */
  height?: number;
  /** ضخامت هر خط عمودی (پیش‌فرض ۱.۵) */
  width?: number;
  /** اندازه فونت مقدار زیر بارکد (پیش‌فرض ۱۰) */
  fontSize?: number;
  /** کلاس‌های اختیاری برای تگ img */
  className?: string;
}

/**
 * تصویر بارکد خطی (EAN-13 برای محصول / Code128 برای کدهای دیگر) — برای نمایش داخل سلول جداول.
 *
 * مقدار خالی چیزی رندر نمی‌کند (null).
 */
export function BarcodeImage({
  value,
  height = 32,
  width = 1.5,
  fontSize = 10,
  className,
}: BarcodeImageProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const url = value?.trim()
      ? generateBarcodeDataUrl(value, {
          height,
          width,
          fontSize,
          margin: 2,
          displayValue: true,
        })
      : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- تولید بارکد به canvas/document وابسته است و فقط پس از mount ممکن است؛ محاسبهٔ آن در رندر با SSR ناسازگار می‌شود
    if (active) setSrc(url);
    return () => {
      active = false;
    };
  }, [value, height, width, fontSize]);

  if (!src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={value ?? ""}
      className={className}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
