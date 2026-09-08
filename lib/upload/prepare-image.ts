import { useState } from "react";

/**
 * prepare-image-client — الگوی کافیشاپ:
 * تبدیل/فشرده‌سازی عکس در مرورگر قبل از آپلود (حجم به‌شدت کم می‌شود).
 * - GIF دست‌نخورده (انیمیشن)
 * - تا ۲۴۰۰px کوچک‌نمایی (کیفیت بصری حفظ)
 * - خروجی JPEG با کیفیت ۹۵٪
 */

const MAX_TRANSFER_EDGE = 2400;
const JPEG_QUALITY = 0.95;

export type PreparedImageUpload = {
  file: File;
  previewUrl: string;
  originalWidth: number;
};

function readImageSize(file: File, url: string): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth || 0);
    img.onerror = () => resolve(0);
    img.src = url;
  });
}

export async function prepareImageForUpload(
  file: File,
  existingPreviewUrl?: string,
): Promise<PreparedImageUpload> {
  const previewUrl = existingPreviewUrl ?? URL.createObjectURL(file);

  if (file.type === "image/gif") {
    const originalWidth = await readImageSize(file, previewUrl);
    return { file, previewUrl, originalWidth };
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    const originalWidth = await readImageSize(file, previewUrl);
    return { file, previewUrl, originalWidth };
  }

  const { width, height } = bitmap;
  const originalWidth = width;

  if (width <= MAX_TRANSFER_EDGE && height <= MAX_TRANSFER_EDGE) {
    return { file, previewUrl, originalWidth };
  }

  const scale = Math.min(MAX_TRANSFER_EDGE / width, MAX_TRANSFER_EDGE / height);
  const targetW = Math.round(width * scale);
  const targetH = Math.round(height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return { file, previewUrl, originalWidth };
  }

  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
  });

  if (!blob) {
    return { file, previewUrl, originalWidth };
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  const preparedFile = new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });

  if (existingPreviewUrl) URL.revokeObjectURL(existingPreviewUrl);
  const resizedPreviewUrl = URL.createObjectURL(blob);

  return { file: preparedFile, previewUrl: resizedPreviewUrl, originalWidth };
}

/** React hook برای input[type=file] — فایل را آماده کرده + preview می‌دهد */
export function useImageUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const pick = async (input: File | null) => {
    if (!input) {
      setFile(null);
      setPreview(null);
      return;
    }
    setBusy(true);
    try {
      const prepared = await prepareImageForUpload(input);
      setFile(prepared.file);
      setPreview(prepared.previewUrl);
    } finally {
      setBusy(false);
    }
  };

  return { file, preview, busy, pick, clear: () => { setFile(null); setPreview(null); } };
}
