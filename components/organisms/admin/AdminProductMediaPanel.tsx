"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/atoms/Button";
import { ImageUploader } from "@/components/organisms/ImageUploader";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { ImageUploadSuccess } from "@/types/upload";

interface AdminProductMediaPanelProps {
  productId: string;
}

const DEFAULT_IMAGES = [
  "/images/products/p1.png",
  "/images/products/p2.png",
];

/**
 * گالری چندتصویری محصول (ذخیره محلی تا اتصال API گالری)
 */
export function AdminProductMediaPanel({ productId }: AdminProductMediaPanelProps) {
  const { t } = useLocale();
  const [images, setImages] = useState<string[]>(DEFAULT_IMAGES);
  const [msg, setMsg] = useState("");

  function handleUploaded(result: ImageUploadSuccess) {
    setImages((prev) => [...prev, result.url]);
  }

  function removeImage(url: string) {
    setImages((prev) => prev.filter((u) => u !== url));
  }

  function saveOrder() {
    setMsg(t("admin.catalog.imagesSavedLocal"));
  }

  return (
    <div className="space-y-6">
      <Link
        href={`/admin/products/${productId}/edit`}
        className="text-sm font-dana text-orange-300 hover:underline cursor-pointer"
      >
        ← {t("common.back")}
      </Link>

      <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
        {t("admin.productImages")} #{productId}
      </h2>
      <p className="text-sm font-dana text-gray-500">
        {t("admin.catalog.mediaHint")}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {images.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="relative aspect-square rounded-2xl overflow-hidden border border-gray-100 dark:border-white/10 group"
          >
            <Image src={src} alt="" fill className="object-cover" sizes="200px" />
            <button
              type="button"
              onClick={() => removeImage(src)}
              className="absolute top-2 left-2 rounded-full bg-red-500/90 text-white text-xs px-2 py-0.5 font-dana opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              {t("common.delete")}
            </button>
            {i === 0 && (
              <span className="badge-center absolute bottom-2 right-2 text-[10px] font-dana bg-orange-300/90 text-white px-2 py-0.5 rounded">
                {t("admin.catalog.mainImage")}
              </span>
            )}
          </div>
        ))}
      </div>

      <ImageUploader
        category="products"
        label={t("admin.media.uploadImage")}
        onUploaded={handleUploaded}
      />
      <Button type="button" onClick={saveOrder} className="cursor-pointer">
        {t("admin.saveImageOrder")}
      </Button>
      {msg && <p className="text-sm font-dana text-emerald-600">{msg}</p>}
    </div>
  );
}
