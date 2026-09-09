"use client";

import { useCallback, useState } from "react";
import {
  IMAGE_CATEGORIES,
  type OutputImageFormat,
} from "@/config/upload";
import { uploadImage } from "@/lib/upload/client";
import { useImagePreview } from "@/hooks/useImagePreview";
import { localeToNumberFormat } from "@/lib/i18n/format";
import { useLocale } from "@/components/providers/LocaleProvider";
import type {
  ImageResizeMode,
  ImageUploadSuccess,
  ImageUploaderProps,
} from "@/types/upload";

function formatBytes(bytes: number, numLocale: string): string {
  if (bytes === 0) return "۰ بایت";
  const k = 1024;
  const sizes = ["بایت", "کیلوبایت", "مگابایت"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = parseFloat((bytes / Math.pow(k, i)).toFixed(2));
  return `${value.toLocaleString(numLocale)} ${sizes[i]}`;
}

/**
 * کامپوننت آپلود و بهینه‌سازی تصویر (webp / avif)
 */
export function ImageUploader({
  category,
  label = "آپلود و بهینه‌سازی تصویر",
  defaultFormat = "avif",
  onUploaded,
  className = "",
  showAdvancedOptions = true,
  validationError,
}: ImageUploaderProps) {
  const { locale } = useLocale();
  const numLocale = localeToNumberFormat(locale);
  const { file, previewUrl, dimensions, selectFile, clear } = useImagePreview();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverImageUrl, setServerImageUrl] = useState("");
  const [convertedInfo, setConvertedInfo] = useState<
    Pick<ImageUploadSuccess, "width" | "height" | "size" | "format"> | null
  >(null);

  const [format, setFormat] = useState<OutputImageFormat>(defaultFormat);
  const [resizeMode, setResizeMode] = useState<ImageResizeMode>("auto");
  const [customWidth, setCustomWidth] = useState(1200);
  const [percentage, setPercentage] = useState(50);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = e.target.files?.[0] ?? null;
      setError(null);
      setServerImageUrl("");
      setConvertedInfo(null);
      selectFile(selected);
      e.target.value = "";
    },
    [selectFile]
  );

  const handleUpload = useCallback(async () => {
    if (!file) {
      setError("لطفاً ابتدا یک تصویر انتخاب کنید.");
      return;
    }

    setLoading(true);
    setError(null);

    const result = await uploadImage({
      file,
      category,
      format,
      resizeMode,
      customWidth,
      percentage,
      originalWidth: dimensions.width,
    });

    setLoading(false);

    if (!result.success) {
      setError(result.error);
      return;
    }

    setServerImageUrl(result.url);
    setConvertedInfo({
      width: result.width,
      height: result.height,
      size: result.size,
      format: result.format,
    });
    onUploaded?.(result);
  }, [
    file,
    category,
    format,
    resizeMode,
    customWidth,
    percentage,
    dimensions.width,
    onUploaded,
  ]);

  const handleReset = useCallback(() => {
    clear();
    setLoading(false);
    setError(null);
    setServerImageUrl("");
    setConvertedInfo(null);
    setFormat(defaultFormat);
    setResizeMode("auto");
    setCustomWidth(1200);
    setPercentage(50);
  }, [clear, defaultFormat]);

  const categoryLabel =
    IMAGE_CATEGORIES.find((c) => c === category) ?? category;

  return (
    <div
      className={`w-full max-w-2xl mx-auto p-6 bg-white dark:bg-zinc-700 border border-gray-100 dark:border-white/10 rounded-4xl shadow ${className}`}
    >
      <h3 className="text-xl font-dana-demibold text-zinc-700 dark:text-white mb-1 text-center">
        {label}
      </h3>
      <p className="text-xs text-center text-gray-400 mb-5 font-dana">
        ذخیره در:{" "}
        <span className="text-orange-300 font-dana-medium" dir="ltr">
          /images/{categoryLabel}/
        </span>
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 font-dana"
        >
          {error}
        </div>
      )}

      <div
        className={`w-full min-h-64 border-2 border-dashed rounded-3xl relative overflow-hidden mb-6 flex items-center justify-center p-4 ${
          validationError && !previewUrl && !serverImageUrl
            ? "border-red-400 bg-red-50/40 dark:border-red-500/60 dark:bg-red-950/20"
            : "border-gray-200 dark:border-white/20 bg-gray-50/50 dark:bg-zinc-800/50"
        }`}
      >
        {!previewUrl ? (
          <label className="w-full h-full min-h-56 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-zinc-800 transition-all text-center">
            <span className="text-4xl mb-2" aria-hidden>
              📸
            </span>
            {validationError && !serverImageUrl ? (
              <p className="text-sm font-dana-medium text-red-500 dark:text-red-400">
                {validationError}
              </p>
            ) : (
              <p className="text-sm text-zinc-700 dark:text-white font-dana-medium">
                برای انتخاب تصویر کلیک کنید
              </p>
            )}
            <p className="text-xs text-gray-400 mt-1 font-dana">
              PNG، JPG، WEBP — حداکثر ۱۰ مگابایت
            </p>
            <input
              type="file"
              className="hidden"
              accept={ALLOWED_ACCEPT}
              onChange={handleFileChange}
            />
          </label>
        ) : (
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
            <PreviewPanel
              title="تصویر مبدأ"
              imageUrl={previewUrl}
              width={dimensions.width}
              height={dimensions.height}
              ext={file?.name.split(".").pop()}
              size={file?.size ?? 0}
              onChange={handleFileChange}
              showChangeOverlay={!serverImageUrl && !loading}
            />

            <PreviewPanel
              title="خروجی بهینه‌شده"
              imageUrl={serverImageUrl}
              width={convertedInfo?.width}
              height={convertedInfo?.height}
              ext={convertedInfo?.format}
              size={convertedInfo?.size}
              loading={loading}
              empty={!serverImageUrl && !loading}
              highlight
            />
          </div>
        )}
      </div>

      {previewUrl && !serverImageUrl && showAdvancedOptions && (
        <div className="bg-gray-50/60 dark:bg-zinc-800/60 p-4 rounded-3xl border border-gray-100 dark:border-white/10 mb-6">
          <p className="text-sm font-dana-medium text-zinc-700 dark:text-white mb-2">
            فرمت خروجی:
          </p>
          <div className="grid grid-cols-2 gap-2 bg-white dark:bg-zinc-700 p-1 rounded-xl border border-gray-200 dark:border-white/10 mb-4">
            {(["avif", "webp"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`py-2 rounded-lg text-xs font-dana-demibold uppercase transition-all ${
                  format === f
                    ? "bg-teal-600 text-white dark:bg-emerald-500"
                    : "text-gray-500 hover:bg-gray-50 dark:hover:bg-zinc-600"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <p className="text-sm font-dana-medium text-zinc-700 dark:text-white mb-3">
            تغییر اندازه:
          </p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {(
              [
                ["auto", "خودکار"],
                ["custom", "عرض دلخواه"],
                ["percent", "درصد"],
              ] as const
            ).map(([mode, labelFa]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setResizeMode(mode)}
                className={`py-2 px-2 rounded-xl text-xs font-dana-medium transition-all ${
                  resizeMode === mode
                    ? "bg-teal-600 text-white dark:bg-emerald-500"
                    : "bg-white dark:bg-zinc-700 text-gray-600 border border-gray-200 dark:border-white/10"
                }`}
              >
                {labelFa}
              </button>
            ))}
          </div>

          {resizeMode === "custom" && (
            <div className="flex items-center gap-3 p-3 bg-white dark:bg-zinc-700 rounded-xl border border-gray-200 dark:border-white/10 mb-4">
              <label className="text-xs font-dana text-gray-500 shrink-0">
                حداکثر عرض (px):
              </label>
              <input
                type="number"
                value={customWidth}
                onChange={(e) => setCustomWidth(Number(e.target.value))}
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-white/10 rounded-lg px-3 py-1.5 text-sm w-32 font-dana"
              />
            </div>
          )}

          {resizeMode === "percent" && (
            <div className="flex flex-col gap-2 p-3 bg-white dark:bg-zinc-700 rounded-xl border border-gray-200 dark:border-white/10 mb-4">
              <div className="flex justify-between text-xs font-dana text-gray-500">
                <span>مقیاس:</span>
                <span className="text-teal-600 dark:text-emerald-500 font-dana-medium">
                  {percentage}% (
                  {Math.round((dimensions.width * percentage) / 100)}px)
                </span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={percentage}
                onChange={(e) => setPercentage(Number(e.target.value))}
                className="w-full accent-teal-600"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleUpload}
            disabled={loading}
            className="w-full py-4 bg-teal-600 hover:bg-teal-700 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-dana-demibold rounded-2xl text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "در حال تبدیل و فشرده‌سازی…" : "آپلود و بهینه‌سازی"}
          </button>
        </div>
      )}

      {previewUrl && serverImageUrl && convertedInfo && (
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="sm:w-1/3 py-3.5 bg-white dark:bg-zinc-700 text-gray-500 font-dana-medium rounded-2xl text-sm border border-gray-200 dark:border-white/10 hover:bg-gray-50"
          >
            شروع مجدد
          </button>
          <a
            href={serverImageUrl}
            download={`optimized.${convertedInfo.format}`}
            className="flex-1 py-3.5 text-center bg-teal-600 dark:bg-emerald-500 text-white rounded-2xl text-sm font-dana-demibold hover:opacity-90 transition-all"
          >
            دانلود تصویر بهینه‌شده
          </a>
        </div>
      )}
    </div>
  );
}

const ALLOWED_ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";

interface PreviewPanelProps {
  title: string;
  imageUrl?: string;
  width?: number;
  height?: number;
  ext?: string;
  size?: number;
  loading?: boolean;
  empty?: boolean;
  highlight?: boolean;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  showChangeOverlay?: boolean;
}

/**
 * پنل پیش‌نمایش تک‌تصویر
 */
function PreviewPanel({
  title,
  imageUrl,
  width = 0,
  height = 0,
  ext,
  size = 0,
  loading,
  empty,
  highlight,
  onChange,
  showChangeOverlay,
}: PreviewPanelProps) {
  const { locale } = useLocale();
  const numLocale = localeToNumberFormat(locale);
  return (
    <div
      className={`h-full min-h-48 flex flex-col items-center justify-between rounded-2xl border p-3 relative ${
        highlight
          ? empty
            ? "border-dashed border-gray-200 dark:border-white/10 bg-gray-50/20"
            : "border-teal-200 dark:border-emerald-500/30 bg-white dark:bg-zinc-700"
          : "border-gray-100 dark:border-white/10 bg-white dark:bg-zinc-700"
      }`}
    >
      <span
        className={`text-[10px] font-dana-medium tracking-wider ${
          highlight ? "text-teal-600 dark:text-emerald-500" : "text-gray-400"
        }`}
      >
        {title}
      </span>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2">
          <div className="w-7 h-7 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-dana text-teal-600">در حال پردازش…</span>
        </div>
      ) : imageUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={title}
            className="max-w-full max-h-28 object-contain rounded-lg"
          />
          <div className="flex flex-col items-center gap-0.5 mt-2 w-full border-t border-gray-50 dark:border-white/10 pt-1.5">
            <span className="text-[11px] font-dana-demibold text-zinc-700 dark:text-white">
              {width} × {height} px
            </span>
            <div className="flex gap-2 text-[10px] font-dana">
              {ext && (
                <span className="bg-gray-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded uppercase">
                  {ext}
                </span>
              )}
              {size > 0 && (
                <span className="bg-teal-600 text-white px-1.5 py-0.5 rounded">
                  {formatBytes(size, numLocale)}
                </span>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center opacity-50">
          <span className="text-2xl mb-1" aria-hidden>
            ✨
          </span>
          <span className="text-xs font-dana text-gray-400">در انتظار آپلود</span>
        </div>
      )}

      {showChangeOverlay && onChange && (
        <label className="absolute inset-x-2 top-8 bottom-16 bg-zinc-900/10 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl cursor-pointer text-xs font-dana-medium backdrop-blur-sm">
          تعویض تصویر
          <input
            type="file"
            className="hidden"
            accept={ALLOWED_ACCEPT}
            onChange={onChange}
          />
        </label>
      )}
    </div>
  );
}

export default ImageUploader;
