import sharp from "sharp";
import type { OutputImageFormat } from "@/config/upload";
import { DEFAULT_AUTO_MAX_WIDTH } from "@/config/upload";
import type { ImageResizeMode } from "@/types/upload";

export interface ProcessImageOptions {
  buffer: Buffer;
  format: OutputImageFormat;
  resizeMode: ImageResizeMode;
  customWidth: number;
  percentage: number;
  originalWidth: number;
}

export interface ProcessedImageResult {
  buffer: Buffer;
  width: number;
  height: number;
}

/**
 * فشرده‌سازی و تبدیل تصویر به webp یا avif با Sharp
 */
export async function processImage(
  options: ProcessImageOptions
): Promise<ProcessedImageResult> {
  const {
    buffer,
    format,
    resizeMode,
    customWidth,
    percentage,
    originalWidth,
  } = options;

  let instance = sharp(buffer);
  let targetWidth: number | null = null;

  if (resizeMode === "custom" && customWidth > 0) {
    targetWidth = customWidth;
  } else if (resizeMode === "percent" && originalWidth > 0) {
    targetWidth = Math.round((originalWidth * percentage) / 100);
  } else if (resizeMode === "auto") {
    targetWidth = DEFAULT_AUTO_MAX_WIDTH;
  }

  if (targetWidth) {
    instance = instance.resize({
      width: targetWidth,
      withoutEnlargement: true,
    });
  }

  if (format === "avif") {
    instance = instance.avif({ quality: 65, effort: 2 });
  } else {
    instance = instance.webp({ quality: 75, effort: 2 });
  }

  const outputBuffer = await instance.toBuffer();
  const metadata = await sharp(outputBuffer).metadata();

  return {
    buffer: outputBuffer,
    width: metadata.width ?? targetWidth ?? 0,
    height: metadata.height ?? 0,
  };
}
