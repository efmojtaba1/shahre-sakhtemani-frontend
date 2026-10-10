"use client";

import { useEffect, useState } from "react";

import { generateQrDataUrl } from "@/lib/generate-qr";

interface QrImageProps {
  /** متنی که باید داخل QR کد شود (مثلاً بارکد) */
  value: string;
  /** اندازهٔ تصویر به پیکسل (دو برابر برای صفحه‌های Retina رسم می‌شود) */
  size?: number;
  /** کلاس‌های اختیاری برای تگ img */
  className?: string;
}

/**
 * نمایش QR کدِ یک رشته با استفاده از دوربین گوشی قابل اسکن است.
 * متن داخل QR دقیقاً همان مقدار value است تا با اسکنر داخلی پروژه سازگار باشد.
 */
export function QrImage({ value, size = 96, className }: QrImageProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(value, { size: size * 2 }).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={value}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: "pixelated" }}
    />
  );
}

/**
 * نسخهٔ سرور-ساید QR: چون صفحهٔ محصول یک Server Component است و
 * نمی‌توان useEffect گذاشت، QR را در build/runtime سرور تولید می‌کنیم.
 */
export async function QrImageServer({
  value,
  size = 96,
  className,
}: QrImageProps) {
  const src = await generateQrDataUrl(value, { size: size * 2 });
  if (!src) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={value}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
