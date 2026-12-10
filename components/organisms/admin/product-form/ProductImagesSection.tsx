"use client";

import { TabNavButtons } from "./FormChrome";
import { SPECS_TAB_CLASS } from "./form-classes";
import { GalleryImage, galleryImageSrc, isBlobUrl } from "./gallery-utils";
import { Icon } from "@/components/atoms/Icon";
import { useFlipGrid, AdminScrollableGallery, ADMIN_IMAGE_HALF_CLASS, ADMIN_THUMB_CLASS, ADMIN_ADD_CIRCLE_CLASS, ADMIN_IMAGE_CAPTION_BAR_CLASS, ADMIN_IMAGE_PAIR_ROW_CLASS, ADMIN_IMAGE_DELETE_BADGE_CLASS, ADMIN_IMAGE_GALLERY_BOX_CLASS, ADMIN_IMAGE_MAIN_BADGE_CLASS, ADMIN_IMAGE_CAPTION_INPUT_CLASS, ADMIN_THUMB_ARROW_CLASS } from "@/components/molecules/admin/AdminImagePair";
import { useLocale } from "@/components/providers/LocaleProvider";
import { formatIntegerDigits } from "@/lib/i18n/format";
import { useState, useEffect, useRef } from "react";

export function ProductImagesSection({
  locale,
  imageCount,
  imageInputRef,
  galleryImages,
  imageUploading,
  handleImages,
  mainImageIndex,
  setPreviewImageSrc,
  setGalleryImages,
  setMainImageIndex,
  removeGalleryImage,
  onGo,
}: {
  locale: "fa" | "en" | "ar";
  imageCount: number;
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  galleryImages: GalleryImage[];
  imageUploading: boolean;
  handleImages: (e: React.ChangeEvent<HTMLInputElement>) => void;
  mainImageIndex: number;
  setPreviewImageSrc: React.Dispatch<React.SetStateAction<string | null>>;
  setGalleryImages: React.Dispatch<React.SetStateAction<GalleryImage[]>>;
  setMainImageIndex: React.Dispatch<React.SetStateAction<number>>;
  removeGalleryImage: (index: number) => void;
  onGo: (tab: number) => void;
}) {
  const { t, dir } = useLocale();
  /** با هر تعویض، پیش‌نمایش اصلی دوباره mount می‌شود تا انیمیشن ورود پخش شود */
  const [swapTick, setSwapTick] = useState(0);
  /** تصویر اصلی قبلی که تازه به گالری برگشته — یک‌بار انیمیشن pop می‌گیرد */
  const [poppedId, setPoppedId] = useState<string | null>(null);

  // پس از پایان انیمیشن، نشانه پاک می‌شود تا تعویض بعدی دوباره انیمیشن بگیرد
  useEffect(() => {
    if (!poppedId) return;
    const timer = window.setTimeout(() => setPoppedId(null), 460);
    return () => window.clearTimeout(timer);
  }, [poppedId]);

  const mainIndex = galleryImages.length
    ? Math.min(Math.max(mainImageIndex, 0), galleryImages.length - 1)
    : 0;
  const mainImage = galleryImages[mainIndex] ?? null;

  /** ref آیتم‌های گالری برای انیمیشن نرم جابه‌جایی (FLIP) */
  const galleryItemRefs = useRef(new Map<string, HTMLDivElement>());
  useFlipGrid(galleryItemRefs, galleryImages);

  /** ترتیب نمایش تصاویر گالری (بدون تصویر اصلی) */
  const visibleOrder = galleryImages
    .map((_, i) => i)
    .filter((i) => i !== mainIndex);

  /**
   * جابه‌جایی یک تصویر گالری با همسایه‌اش.
   *
   * نکته: تصویر اصلی از گرید حذف شده و خانه‌اش در آرایه باید دست‌نخورده
   * بماند؛ بنابراین به‌جای swap خام روی آرایهٔ کامل، ترتیب «سایر تصاویر»
   * را جابه‌جا و دوباره در خانه‌های غیرِ اصلی می‌چینیم. وگرنه با رد شدن از
   * روی ایندکس اصلی، تصویر اصلی عوض می‌شد.
   */
  function moveGalleryItem(index: number, delta: 1 | -1) {
    setGalleryImages((prev) => {
      const order = prev.map((_, i) => i).filter((i) => i !== mainIndex);
      const pos = order.indexOf(index);
      const targetPos = pos + delta;
      if (pos === -1 || targetPos < 0 || targetPos >= order.length) return prev;

      const nextOrder = [...order];
      [nextOrder[pos], nextOrder[targetPos]] = [
        nextOrder[targetPos],
        nextOrder[pos],
      ];

      const reordered = nextOrder.map((i) => prev[i]);
      const next = prev.slice();
      let k = 0;
      for (let i = 0; i < next.length; i++) {
        if (i === mainIndex) continue;
        next[i] = reordered[k++];
      }
      return next;
    });
  }

  /** انتخاب تصویر گالری به‌عنوان اصلی — اصلی قبلی جای آن را در گالری می‌گیرد */
  function selectAsMain(index: number) {
    if (index === mainIndex) return;
    const previousMain = galleryImages[mainIndex];
    setPoppedId(previousMain?.id ?? null);
    setMainImageIndex(index);
    setSwapTick((tick) => tick + 1);
  }

  const clearFresh = (id: string) =>
    setGalleryImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, fresh: undefined } : img))
    );

  const handleImageError = (img: GalleryImage) => {
    if (!img.persistedUrl || !isBlobUrl(img.url) || img.preferBlob) return;
    setGalleryImages((prev) =>
      prev.map((p) => (p.id === img.id ? { ...p, preferBlob: true } : p))
    );
  };

  return (
    <div className={SPECS_TAB_CLASS}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        disabled={imageUploading}
        onChange={handleImages}
        className="sr-only"
      />

      <div dir="rtl" className={ADMIN_IMAGE_PAIR_ROW_CLASS}>
        {/* ── باکس تصویر اصلی (سمت راست در RTL) ── */}
        <div className={ADMIN_IMAGE_HALF_CLASS}>
          {mainImage ? (
            <>
              <div
                key={`${mainImage.id}-${swapTick}`}
                className="admin-image-swap-in absolute inset-0 cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={t("admin.catalog.mainImageBoxTitle")}
                onClick={() => setPreviewImageSrc(galleryImageSrc(mainImage))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setPreviewImageSrc(galleryImageSrc(mainImage));
                  }
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={galleryImageSrc(mainImage)}
                  alt=""
                  className="h-full w-full object-cover"
                  onLoad={() => {
                    if (mainImage.fresh) clearFresh(mainImage.id);
                  }}
                  onError={() => handleImageError(mainImage)}
                />
              </div>
              {mainImage.uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45 px-2 text-center">
                  <span className="text-[10px] font-dana leading-snug text-white">
                    {t("admin.catalog.imageOptimizingShort")}
                  </span>
                </div>
              )}
              <span className={ADMIN_IMAGE_MAIN_BADGE_CLASS}>
                {t("admin.catalog.mainImageBadge")}
              </span>
              {/* متن جایگزین تصویر اصلی — دقیقاً مثل فرم مقاله، فقط روی تصویر اصلی */}
              <div className={ADMIN_IMAGE_CAPTION_BAR_CLASS}>
                <input
                  type="text"
                  aria-label={t("admin.catalog.mainImageAltAria")}
                  value={mainImage.alt ?? ""}
                  disabled={mainImage.uploading}
                  onChange={(e) =>
                    setGalleryImages((prev) =>
                      prev.map((p) =>
                        p.id === mainImage.id
                          ? { ...p, alt: e.target.value }
                          : p
                      )
                    )
                  }
                  placeholder={t("admin.catalog.mainImageAltPlaceholder")}
                  className={ADMIN_IMAGE_CAPTION_INPUT_CLASS}
                />
              </div>
              {/* حذف تصویر اصلی — همان دکمهٔ گرد حذف تامبنیل‌های گالری، با هاور ظاهر می‌شود */}
              <button
                type="button"
                aria-label={t("common.delete")}
                title={t("common.delete")}
                disabled={mainImage.uploading}
                onClick={() => removeGalleryImage(mainIndex)}
                className={`${ADMIN_IMAGE_DELETE_BADGE_CLASS} left-1 top-1`}
              >
                <Icon name="x-mark" className="h-3 w-3" />
              </button>
            </>
          ) : (
            <button
              type="button"
              aria-label={t("admin.catalog.addProductImages")}
              onClick={() => imageInputRef.current?.click()}
              className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 p-4 text-center hover:bg-gray-50 dark:hover:bg-white/5"
            >
              <span className={ADMIN_ADD_CIRCLE_CLASS}>
                <Icon name="plus" className="h-5 w-5 shrink-0" />
              </span>
              <span className="text-sm font-dana text-zinc-700 dark:text-white">
                {t("admin.catalog.mainImageBoxTitle")}
              </span>
              <span className="text-xs font-dana text-gray-500">
                {t("admin.catalog.imagePreviewHint")}
              </span>
            </button>
          )}
        </div>

        {/* ── باکس سایر تصاویر (سمت چپ در RTL) ── */}
        <div className={ADMIN_IMAGE_GALLERY_BOX_CLASS}>
          <div className="flex shrink-0 items-center justify-between gap-2 px-1">
            <span className="text-xs font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.catalog.otherImagesBoxTitle")}
            </span>
            <span className="text-[11px] font-dana text-gray-500">
              {t("admin.catalog.imagesCount", {
                count: formatIntegerDigits(imageCount, locale),
              })}
            </span>
          </div>

          {galleryImages.length === 0 ? (
            <button
              type="button"
              aria-label={t("admin.catalog.addProductImages")}
              onClick={() => imageInputRef.current?.click()}
              className="flex min-h-0 flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl p-4 text-center hover:bg-gray-50 dark:hover:bg-white/5"
            >
              <span className={ADMIN_ADD_CIRCLE_CLASS}>
                <Icon name="plus" className="h-5 w-5 shrink-0" />
              </span>
              <span className="text-sm font-dana text-zinc-700 dark:text-white">
                {t("admin.catalog.addProductImages")}
              </span>
            </button>
          ) : (
            <AdminScrollableGallery>
              {visibleOrder.map((i, pos) => {
                const p = galleryImages[i];
                if (!p) return null;
                return (
                  <div
                    key={p.id}
                    ref={(el) => {
                      if (el) galleryItemRefs.current.set(p.id, el);
                      else galleryItemRefs.current.delete(p.id);
                    }}
                    className={`${ADMIN_THUMB_CLASS} ${
                      poppedId === p.id ? "admin-thumb-pop-in" : ""
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={galleryImageSrc(p)}
                      alt=""
                      className="absolute inset-0 h-full w-full cursor-pointer object-cover"
                      onClick={() => setPreviewImageSrc(galleryImageSrc(p))}
                      onLoad={() => {
                        if (p.fresh) clearFresh(p.id);
                      }}
                      onError={() => handleImageError(p)}
                    />
                    {p.uploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 px-2 text-center">
                        <span className="text-[10px] font-dana leading-snug text-white">
                          {t("admin.catalog.imageOptimizingShort")}
                        </span>
                      </div>
                    )}
                    {/* دکمه‌های جابه‌جایی — با هاور روی تصویر ظاهر می‌شوند */}
                    <button
                      type="button"
                      aria-label={t("admin.catalog.moveImagePrev")}
                      title={t("admin.catalog.moveImagePrev")}
                      disabled={p.uploading || pos === 0}
                      onClick={() => moveGalleryItem(i, -1)}
                      className={`${ADMIN_THUMB_ARROW_CLASS} right-1`}
                    >
                      <Icon
                        name={dir === "rtl" ? "chevron-right-mini" : "chevron-left-mini"}
                        className="h-4 w-4"
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={t("admin.catalog.moveImageNext")}
                      title={t("admin.catalog.moveImageNext")}
                      disabled={p.uploading || pos === visibleOrder.length - 1}
                      onClick={() => moveGalleryItem(i, 1)}
                      className={`${ADMIN_THUMB_ARROW_CLASS} left-1`}
                    >
                      <Icon
                        name={dir === "rtl" ? "chevron-left-mini" : "chevron-right-mini"}
                        className="h-4 w-4"
                      />
                    </button>
                    {/* دکمهٔ انتخاب به‌عنوان اصلی — با هاور روی تصویر ظاهر می‌شود */}
                    <button
                      type="button"
                      disabled={p.uploading}
                      onClick={() => selectAsMain(i)}
                      className="absolute inset-x-0 bottom-0 flex cursor-pointer items-center justify-center gap-1 bg-gradient-to-t from-black/85 via-black/55 to-transparent pb-1 pt-5 text-[10px] font-dana text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 max-lg:opacity-100 disabled:cursor-not-allowed"
                    >
                      <Icon name="star" className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {t("admin.catalog.setAsMain")}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={t("common.delete")}
                      title={t("common.delete")}
                      disabled={p.uploading}
                      onClick={() => removeGalleryImage(i)}
                      className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-red-500/90 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 max-lg:opacity-100 disabled:pointer-events-none disabled:cursor-default disabled:opacity-40"
                    >
                      <Icon name="x-mark" className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                aria-label={t("admin.catalog.addProductImages")}
                onClick={() => imageInputRef.current?.click()}
                className="flex aspect-square w-full cursor-pointer items-center justify-center rounded-xl border border-dashed border-gray-300 text-zinc-500 hover:border-orange-300/60 hover:text-orange-300 dark:border-white/15 dark:text-gray-400"
              >
                <Icon name="plus" className="h-5 w-5 shrink-0" />
              </button>
            </AdminScrollableGallery>
          )}
        </div>
      </div>

      <TabNavButtons current={3} onGo={onGo} locale={locale} />
    </div>
  );
}

