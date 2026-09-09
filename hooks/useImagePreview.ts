"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ImageDimensions {
  width: number;
  height: number;
}

/**
 * مدیریت پیش‌نمایش تصویر با Object URL و آزادسازی حافظه
 */
export function useImagePreview() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [dimensions, setDimensions] = useState<ImageDimensions>({
    width: 0,
    height: 0,
  });
  const objectUrlRef = useRef<string | null>(null);

  /** آزادسازی URL قبلی */
  const revokeCurrentUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  /**
   * انتخاب فایل جدید و ساخت پیش‌نمایش
   */
  const selectFile = useCallback(
    (selected: File | null) => {
      revokeCurrentUrl();
      setFile(selected);

      if (!selected) {
        setPreviewUrl("");
        setDimensions({ width: 0, height: 0 });
        return;
      }

      const url = URL.createObjectURL(selected);
      objectUrlRef.current = url;
      setPreviewUrl(url);

      const img = new Image();
      img.onload = () => {
        setDimensions({ width: img.width, height: img.height });
      };
      img.onerror = () => {
        setDimensions({ width: 0, height: 0 });
      };
      img.src = url;
    },
    [revokeCurrentUrl]
  );

  /** پاک‌سازی کامل */
  const clear = useCallback(() => {
    revokeCurrentUrl();
    setFile(null);
    setPreviewUrl("");
    setDimensions({ width: 0, height: 0 });
  }, [revokeCurrentUrl]);

  useEffect(() => () => revokeCurrentUrl(), [revokeCurrentUrl]);

  return {
    file,
    previewUrl,
    dimensions,
    selectFile,
    clear,
  };
}
