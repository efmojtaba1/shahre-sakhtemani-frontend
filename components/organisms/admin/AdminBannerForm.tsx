"use client";

import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import {
  FORM_FIELD_LABEL_CLASS,
  FORM_PANEL_CLASS,
  LABEL_TO_FIELD_CLASS,
  PRODUCT_TAB_ACTIVE_CLASS,
  PRODUCT_TAB_IDLE_CLASS,
  SPECS_TAB_CLASS,
  TAB_CONTENT_CLASS,
} from "@/components/organisms/admin/AdminProductForm";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import {
  BANNER_LOCALES,
  bannerToFormTranslations,
  emptyBannerTranslations,
  type AdminBannerFormValues,
  type BannerLocale,
  type BannerTranslationsForm,
} from "@/hooks/queries/use-admin-banners";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import { prepareImageForUpload } from "@/lib/upload/prepare-image-client";
import { BANNER_TYPE_OPTIONS } from "@/lib/banner-types";
import type { Banner, BannerType } from "@/types/models";

const TABS = [
  { id: 1, label: "مشخصات", mobile: "مشخصات" },
  { id: 2, label: "تصویر", mobile: "تصویر" },
  { id: 3, label: "متن‌ها", mobile: "متن‌ها" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const LOCALE_LABELS: Record<BannerLocale, string> = {
  fa: "فارسی",
  en: "انگلیسی",
  ar: "عربی",
};

const FIELD_HEIGHT_CLASS = "min-h-[2.625rem]";
const INPUT_CLASS = `w-full ${FIELD_HEIGHT_CLASS} rounded-xl bg-field px-4 text-sm font-dana text-ink outline-none dark:text-white`;
const IMAGE_BOX_CLASS =
  "relative flex h-40 w-full items-center justify-center overflow-hidden rounded-2xl border border-dashed border-gray-300 bg-field text-xs text-zinc-500 dark:border-white/15 dark:text-gray-400 md:h-56";

interface AdminBannerFormProps {
  title: string;
  initial?: Banner | null;
  submitLabel: string;
  pending: boolean;
  serverError: string | null;
  onSubmit: (values: AdminBannerFormValues) => void;
  onCancel: () => void;
  onBack: () => void;
}

export function AdminBannerForm({
  title,
  initial,
  submitLabel,
  pending,
  serverError,
  onSubmit,
  onCancel,
  onBack,
}: AdminBannerFormProps) {
  const [activeTab, setActiveTab] = useState<TabId>(1);
  const [activeLocale, setActiveLocale] = useState<BannerLocale>("fa");
  const [type, setType] = useState<BannerType>(initial?.type ?? "main_slider");
  const [priority, setPriority] = useState(String(initial?.priority ?? 0));
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [buttonLink, setButtonLink] = useState(initial?.button_link ?? "");
  const [buttonIcon, setButtonIcon] = useState(initial?.button_icon ?? "");
  const [translations, setTranslations] = useState<BannerTranslationsForm>(
    initial ? bannerToFormTranslations(initial) : emptyBannerTranslations()
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // آزادسازی blob آدرس قبلی هنگام تعویض تصویر
  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const existingImageSrc = initial?.image_url
    ? resolvePublicImageDisplayUrl(uploadedDisplayUrl(initial.image_url))
    : null;
  const imageSrc = imagePreview ?? existingImageSrc;

  async function pickImage(file: File | null) {
    setLocalError(null);
    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }
    setImageBusy(true);
    try {
      const prepared = await prepareImageForUpload(file);
      setImageFile(prepared.file);
      setImagePreview(prepared.previewUrl);
    } finally {
      setImageBusy(false);
    }
  }

  function patchTranslation(
    locale: BannerLocale,
    patch: Partial<BannerTranslationsForm[BannerLocale]>
  ) {
    setTranslations((prev) => ({
      ...prev,
      [locale]: { ...prev[locale], ...patch },
    }));
  }

  function validateAll(): string | null {
    if (!translations.fa.title.trim()) return "عنوان فارسی الزامی است.";
    if (!Number.isFinite(Number(priority)) || Number(priority) < 0) {
      return "اولویت باید عددی صفر یا بیشتر باشد.";
    }
    if (!initial && !imageFile) return "تصویر بنر الزامی است.";
    return null;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const error = validateAll();
    if (error) {
      setLocalError(error);
      if (error.includes("تصویر")) setActiveTab(2);
      else if (error.includes("عنوان")) {
        setActiveTab(3);
        setActiveLocale("fa");
      } else setActiveTab(1);
      return;
    }

    onSubmit({
      type,
      priority: Number(priority) || 0,
      isActive,
      buttonLink: buttonLink.trim(),
      buttonIcon: buttonIcon.trim(),
      image: imageFile,
      translations: {
        fa: {
          title: translations.fa.title.trim(),
          description: translations.fa.description.trim(),
          buttonText: translations.fa.buttonText.trim(),
        },
        en: {
          title: translations.en.title.trim(),
          description: translations.en.description.trim(),
          buttonText: translations.en.buttonText.trim(),
        },
        ar: {
          title: translations.ar.title.trim(),
          description: translations.ar.description.trim(),
          buttonText: translations.ar.buttonText.trim(),
        },
      },
    });
  }

  const error = localError ?? serverError;
  const isLastTab = activeTab === TABS[TABS.length - 1].id;

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 w-full flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">{title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={onBack} className={ADMIN_SECONDARY_ACTION_CLASS}>
            <span className="max-lg:hidden">
              <AdminBackIcon />
            </span>
            <span>بازگشت</span>
          </button>
        </div>
      </div>

      <div className={`${FORM_PANEL_CLASS} relative`}>
        <nav className="flex w-full shrink-0 items-stretch gap-1.5 px-4 pt-3 pb-1" aria-label="مراحل ثبت بنر">
          {TABS.map((tab, idx) => (
            <div key={tab.id} className="flex min-w-0 flex-1 items-stretch">
              {idx > 0 && (
                <span className="mx-1.5 h-4 w-px shrink-0 self-center bg-gray-200 dark:bg-white/10" aria-hidden />
              )}
              <button
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={activeTab === tab.id ? "step" : undefined}
                className={`min-w-0 flex-1 cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap rounded-xl px-2 py-1.5 text-center text-xs font-dana-medium transition-all lg:text-sm ${
                  activeTab === tab.id ? PRODUCT_TAB_ACTIVE_CLASS : PRODUCT_TAB_IDLE_CLASS
                }`}
              >
                <span className="lg:hidden">{tab.mobile}</span>
                <span className="hidden lg:inline">
                  {tab.id}. {tab.label}
                </span>
              </button>
            </div>
          ))}
        </nav>

        <div className={TAB_CONTENT_CLASS}>
          {activeTab === 1 && (
            <div className={SPECS_TAB_CLASS}>
              <div className={LABEL_TO_FIELD_CLASS}>
                <label className={FORM_FIELD_LABEL_CLASS} htmlFor="banner-type">
                  نوع بنر *
                </label>
                <select
                  id="banner-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as BannerType)}
                  className={INPUT_CLASS}
                >
                  {BANNER_TYPE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className={LABEL_TO_FIELD_CLASS}>
                  <Input
                    label="اولویت نمایش"
                    type="number"
                    min={0}
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  />
                  <p className="mt-1 text-[11px] text-zinc-500 dark:text-gray-400">
                    عدد کمتر، زودتر نمایش داده می‌شود.
                  </p>
                </div>
                <div className={LABEL_TO_FIELD_CLASS}>
                  <span className={FORM_FIELD_LABEL_CLASS}>وضعیت نمایش</span>
                  <button
                    type="button"
                    onClick={() => setIsActive((v) => !v)}
                    className={`flex ${FIELD_HEIGHT_CLASS} w-full items-center justify-between rounded-xl bg-field px-4 text-sm font-dana text-ink dark:text-white`}
                  >
                    <span>{isActive ? "فعال — در فروشگاه دیده می‌شود" : "غیرفعال — مخفی"}</span>
                    <span
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        isActive ? "bg-orange-300" : "bg-gray-300 dark:bg-zinc-600"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
                          isActive ? "start-0.5" : "start-[22px]"
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              <div className={LABEL_TO_FIELD_CLASS}>
                <Input
                  label="لینک دکمه"
                  dir="ltr"
                  value={buttonLink}
                  onChange={(e) => setButtonLink(e.target.value)}
                  placeholder="/products یا https://…"
                />
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
                <Input
                  label="آیکون دکمه (اختیاری)"
                  dir="ltr"
                  value={buttonIcon}
                  onChange={(e) => setButtonIcon(e.target.value)}
                  placeholder="shop"
                />
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className={SPECS_TAB_CLASS}>
              <p className="text-xs text-zinc-500 dark:text-gray-400">
                تصویر بنر — JPG، PNG، WebP یا AVIF، حداکثر ۵ مگابایت. ابعاد پیشنهادی اسلایدر: ۱۴۴۰×۴۴۰.
              </p>
              <div className={IMAGE_BOX_CLASS}>
                {imageSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageSrc} alt="پیش‌نمایش بنر" className="h-full w-full object-cover" />
                ) : (
                  <span>تصویری انتخاب نشده است</span>
                )}
                {imageBusy && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <AdminPanelLoading />
                  </span>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                onChange={(e) => pickImage(e.target.files?.[0] ?? null)}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={imageBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className={ADMIN_SECONDARY_ACTION_CLASS}
                >
                  {imageSrc ? "تغییر تصویر" : "انتخاب تصویر"}
                </button>
                {imageSrc && (
                  <button
                    type="button"
                    disabled={imageBusy}
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className={ADMIN_SECONDARY_ACTION_CLASS}
                  >
                    حذف انتخاب
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 3 && (
            <div className={SPECS_TAB_CLASS}>
              <div className="flex gap-1.5">
                {BANNER_LOCALES.map((locale) => (
                  <button
                    key={locale}
                    type="button"
                    onClick={() => setActiveLocale(locale)}
                    className={`flex-1 cursor-pointer rounded-xl px-2 py-1.5 text-center text-xs font-dana-medium transition-all ${
                      activeLocale === locale ? PRODUCT_TAB_ACTIVE_CLASS : PRODUCT_TAB_IDLE_CLASS
                    }`}
                  >
                    {LOCALE_LABELS[locale]}
                  </button>
                ))}
              </div>

              <div className={LABEL_TO_FIELD_CLASS}>
                <Input
                  label={`عنوان (${LOCALE_LABELS[activeLocale]})${activeLocale === "fa" ? " *" : ""}`}
                  dir={activeLocale === "fa" || activeLocale === "ar" ? "rtl" : "ltr"}
                  value={translations[activeLocale].title}
                  onChange={(e) => patchTranslation(activeLocale, { title: e.target.value })}
                />
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
                <label className={FORM_FIELD_LABEL_CLASS}>توضیحات ({LOCALE_LABELS[activeLocale]})</label>
                <textarea
                  value={translations[activeLocale].description}
                  onChange={(e) => patchTranslation(activeLocale, { description: e.target.value })}
                  rows={3}
                  dir={activeLocale === "fa" || activeLocale === "ar" ? "rtl" : "ltr"}
                  className="w-full rounded-xl bg-field px-4 py-2 text-sm font-dana text-ink outline-none dark:text-white"
                />
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
                <Input
                  label={`متن دکمه (${LOCALE_LABELS[activeLocale]})`}
                  dir={activeLocale === "fa" || activeLocale === "ar" ? "rtl" : "ltr"}
                  value={translations[activeLocale].buttonText}
                  onChange={(e) => patchTranslation(activeLocale, { buttonText: e.target.value })}
                />
              </div>
            </div>
          )}

          <div className="shrink-0 space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
            {error && <p className="text-xs font-dana text-red-500">{error}</p>}
            <div className="flex gap-2">
              {activeTab !== 1 && (
                <button
                  type="button"
                  onClick={() => setActiveTab((t) => (t - 1) as TabId)}
                  className={`${ADMIN_SECONDARY_ACTION_CLASS} w-full justify-center`}
                >
                  مرحله قبل
                </button>
              )}
              {!isLastTab ? (
                <button
                  type="button"
                  onClick={() => setActiveTab((t) => (t + 1) as TabId)}
                  className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center`}
                >
                  مرحله بعد
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={pending || imageBusy}
                  className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center disabled:opacity-60`}
                >
                  {pending ? "در حال ذخیره…" : submitLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onCancel}
              className="w-full cursor-pointer py-1 text-center text-xs text-zinc-500 hover:text-zinc-700 dark:text-gray-400 dark:hover:text-white"
            >
              انصراف و بازگشت به لیست
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
