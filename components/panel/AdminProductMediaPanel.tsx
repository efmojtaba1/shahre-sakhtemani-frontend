"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { useImageUpload } from "@/lib/upload/prepare-image";

/**
 * AdminProductMediaPanel — الگوی کافیشاپ:
 * چندعکس همزمان · تعیین عکس اصلی · حذف هر عکس (فشرده‌سازی کلاینت‌ساید).
 * Endpoints: POST /admin/products/{id}/media (multipart image, is_main?),
 *            POST /admin/products/media/{media}/set-main,
 *            DELETE /admin/products/media/{media}
 */

export interface ProductMedia {
  id: number;
  url?: string;
  path?: string;
  is_main?: boolean;
  [k: string]: unknown;
}

function mediaUrl(m: ProductMedia): string {
  const raw = String(m.url ?? m.path ?? "");
  return raw.startsWith("http") ? raw : `${raw.startsWith("/") ? "" : "/"}${raw}`;
}

export function AdminProductMediaPanel({ productId }: { productId: number }) {
  const qc = useQueryClient();
  const upload = useImageUpload();
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-product-media", productId],
    queryFn: () => api.get(`/admin/products/${productId}`).then((r) => r.data),
  });

  const media: ProductMedia[] =
    ((data?.data as Record<string, unknown>)?.media as ProductMedia[] | undefined) ?? [];

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-product-media", productId] });
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  const uploadMedia = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setErr(null);
    try {
      for (const raw of Array.from(files)) {
        const prepared = await import("@/lib/upload/prepare-image").then((m) =>
          m.prepareImageForUpload(raw),
        );
        const fd = new FormData();
        fd.append("image", prepared.file);
        fd.append("is_main", media.length === 0 ? "1" : "0");
        await api.post(`/admin/products/${productId}/media`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      invalidate();
    } catch {
      setErr("آپلود نشد — فرمت/حجم فایل را چک کنید");
    } finally {
      setUploading(false);
    }
  };

  const setMain = useMutation({
    mutationFn: (mediaId: number) =>
      api.post(`/admin/products/media/${mediaId}/set-main`),
    onSuccess: invalidate,
  });

  const removeMedia = useMutation({
    mutationFn: (mediaId: number) => api.delete(`/admin/products/media/${mediaId}`),
    onSuccess: invalidate,
  });

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-colors dark:border-white/10 dark:bg-zinc-800">
      <h3 className="mb-3 text-sm font-bold text-ink dark:text-gray-200">تصاویر محصول</h3>

      {/* grid of media */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-xl bg-surface-lavender/50" />
          ))}
        </div>
      ) : media.length === 0 ? (
        <p className="rounded-xl bg-surface-muted px-4 py-6 text-center text-sm text-ink-muted dark:bg-zinc-900 dark:text-gray-400">
          هنوز تصویری ثبت نشده — اولین عکس را آپلود کنید
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {media.map((m) => {
            const isMain = Boolean(m.is_main);
            return (
              <div
                key={m.id}
                className={`relative overflow-hidden rounded-xl border-2 ${
                  isMain ? "border-success" : "border-transparent"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mediaUrl(m)}
                  alt=""
                  className="aspect-square w-full object-cover"
                  loading="lazy"
                />
                {isMain && (
                  <span className="badge-center absolute start-1 top-1 rounded-md bg-success px-2 py-0.5 text-[10px] font-bold text-white">
                    اصلی
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/50 p-1">
                  {!isMain && (
                    <button
                      onClick={() => setMain.mutate(m.id)}
                      disabled={setMain.isPending}
                      title="تنظیم به عنوان اصلی"
                      className="rounded-md bg-success/90 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-success"
                    >
                      اصلی
                    </button>
                  )}
                  <button
                    onClick={() => confirm("حذف این تصویر؟") && removeMedia.mutate(m.id)}
                    disabled={removeMedia.isPending}
                    title="حذف"
                    className="rounded-md bg-danger/90 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-danger"
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* uploader */}
      <label className="mt-3 flex h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand/40 text-sm font-bold text-brand transition hover:bg-brand/5">
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          multiple
          className="hidden"
          disabled={uploading}
          onChange={(e) => uploadMedia(e.target.files)}
        />
        {uploading ? "در حال فشرده‌سازی و آپلود..." : "＋ افزودن تصاویر (چندتایی — خودکار فشرده می‌شود)"}
      </label>
      {upload.preview && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={upload.preview} alt="" className="mt-2 h-16 rounded-lg object-cover" />
      )}
      {err && <p className="mt-2 text-sm text-danger">{err}</p>}
    </div>
  );
}
