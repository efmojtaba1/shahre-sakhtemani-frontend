"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { IconPicker } from "@/components/molecules/admin/IconPicker";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { FORM_FIELD_LABEL_CLASS, FORM_PANEL_CLASS, LABEL_TO_FIELD_CLASS, PRODUCT_TAB_ACTIVE_CLASS, PRODUCT_TAB_IDLE_CLASS, TAB_CONTENT_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import {
  ADMIN_ADD_CIRCLE_CLASS,
  ADMIN_IMAGE_DELETE_BADGE_CLASS,
} from "@/components/molecules/admin/AdminImagePair";
import { useLocale } from "@/components/providers/LocaleProvider";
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
import { useImageUpload } from "@/lib/upload/prepare-image-client";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import { BANNER_TYPE_OPTIONS } from "@/lib/banner-types";
import type { Banner, BannerType } from "@/types/models";
import { SelectMenu } from "@/components/molecules/SelectMenu";

const TABS = [
  { id: 1, label: "مشخصات", mobile: "مشخصات" },
  { id: 2, label: "تصویر", mobile: "تصویر" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/** کلید فیلدهای قابل خطا در فرم بنر */
type BannerFieldKey = "title" | "priority" | "image";
type BannerFieldErrors = Partial<Record<BannerFieldKey, string>>;

/** ناحیه فیلدهای تب: اسکرول‌دار تا محتوا از کادر فرم بیرون نزند */
const TAB_SCROLL_CLASS = "flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto";
const FIELD_HEIGHT_CLASS = "h-[42px]";
/** هم‌رنگ با Input باکس‌دار (سفید در تم روشن، zinc در تم تیره) */
const INPUT_CLASS = `w-full ${FIELD_HEIGHT_CLASS} rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white`;
const TEXTAREA_CLASS =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-dana text-zinc-700 outline-none transition-all placeholder:text-gray-400 focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";
const IMAGE_BOX_CLASS =
  "group relative flex h-40 w-full overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10 md:h-56";
/** هم‌استایل با دکمه‌های کوچک روی تصویر در فرم‌های محصول/مقاله */
const SMALL_ACTION_CLASS =
  "cursor-pointer rounded-lg border border-gray-200 px-2 py-1 text-xs font-dana text-zinc-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/10 dark:text-gray-300 dark:hover:bg-white/5";

interface AdminBannerFormProps {
  title: string;
  initial?: Banner | null;
  submitLabel: string;
  pending: boolean;
  serverError: string | null;
  onSubmit: (values: AdminBannerFormValues) => void;
  onBack: () => void;
}

export function AdminBannerForm({
  title,
  initial,
  submitLabel,
  pending,
  serverError,
  onSubmit,
  onBack,
}: AdminBannerFormProps) {
  const { locale } = useLocale();
  // تب متن‌ها فقط زبان سایت را نشان می‌دهد (بدون سوییچ دستی)
  const formLocale: BannerLocale = (BANNER_LOCALES as readonly string[]).includes(locale)
    ? (locale as BannerLocale)
    : "fa";
  const [activeTab, setActiveTab] = useState<TabId>(1);
  const [type, setType] = useState<BannerType>(initial?.type ?? "main_slider");
  const [priority, setPriority] = useState(String(initial?.priority ?? 0));
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [buttonLink, setButtonLink] = useState(initial?.button_link ?? "");
  const [buttonIcon, setButtonIcon] = useState(initial?.button_icon ?? "");
  const [translations, setTranslations] = useState<BannerTranslationsForm>(
    initial ? bannerToFormTranslations(initial) : emptyBannerTranslations()
  );
  /** خطاهای اعتبارسنجی هر فیلد — داخل خود فیلد نمایش داده می‌شود، نه توست */
  const [fieldErrors, setFieldErrors] = useState<BannerFieldErrors>({});
  /** هلپر مشترک بهینه‌سازی/فشرده‌سازی تصویر (همان الگوی فرم محصول و مقاله) */
  const imageUpload = useImageUpload();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // آزادسازی blob آدرس قبلی هنگام تعویض تصویر
  useEffect(() => {
    const url = imageUpload.preview;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [imageUpload.preview]);

  const existingImageSrc = initial?.image_url
    ? resolvePublicImageDisplayUrl(uploadedDisplayUrl(initial.image_url))
    : null;
  const imageSrc = imageUpload.preview ?? existingImageSrc;

  function patchTranslation(
    locale: BannerLocale,
    patch: Partial<BannerTranslationsForm[BannerLocale]>
  ) {
    setTranslations((prev) => ({
      ...prev,
      [locale]: { ...prev[locale], ...patch },
    }));
  }

  /** اعتبارسنجی فیلدهای تب مشخصات */
  function validateStep1(): BannerFieldErrors {
    const errors: BannerFieldErrors = {};
    if (!translations.fa.title.trim()) errors.title = "عنوان فارسی الزامی است.";
    if (!Number.isFinite(Number(priority)) || Number(priority) < 0) {
      errors.priority = "اولویت باید عددی صفر یا بیشتر باشد.";
    }
    return errors;
  }

  function validateAll(): BannerFieldErrors {
    const errors = validateStep1();
    if (!initial && !imageUpload.file) errors.image = "تصویر بنر الزامی است.";
    return errors;
  }

  /** فوکوس روی فیلد خطادار — به‌جای نمایش پیام زیر فرم */
  function focusField(id: string) {
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }

  /** مرحله بعد: خطا داخل خود فیلد + فوکوس روی اولین فیلد خطادار */
  function goToNextTab() {
    if (activeTab === 1) {
      const errors = validateStep1();
      setFieldErrors(errors);
      if (errors.title) {
        focusField("banner-title");
        return;
      }
      if (errors.priority) {
        focusField("banner-priority");
        return;
      }
    }
    setActiveTab((t) => (t + 1) as TabId);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validateAll();
    setFieldErrors(errors);
    if (errors.image) {
      setActiveTab(2);
      return;
    }
    if (errors.title || errors.priority) {
      setActiveTab(1);
      focusField(errors.title ? "banner-title" : "banner-priority");
      return;
    }

    onSubmit({
      type,
      priority: Number(priority) || 0,
      isActive,
      buttonLink: buttonLink.trim(),
      buttonIcon: buttonIcon.trim(),
      image: imageUpload.file,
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

      <div data-icon-picker-boundary className={`${FORM_PANEL_CLASS} relative`}>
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
            <div className={TAB_SCROLL_CLASS}>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                <div className={LABEL_TO_FIELD_CLASS}>
                  <label className={FORM_FIELD_LABEL_CLASS} htmlFor="banner-type">
                    نوع بنر *
                  </label>
                  <SelectMenu
                    id="banner-type"
                    value={type}
                    onChange={(next) => setType(next as BannerType)}
                    className={INPUT_CLASS}
                    options={BANNER_TYPE_OPTIONS.map((o) => ({
                      value: o.value,
                      label: o.label,
                    }))}
                  />
                </div>

                <div className={LABEL_TO_FIELD_CLASS}>
                  <span className={FORM_FIELD_LABEL_CLASS}>اولویت نمایش</span>
                  {/* استپر مثل ستون تعداد در سبد فروش حضوری + تایپ دستی */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="افزایش اولویت"
                      onClick={() => setPriority(String((Number(priority) || 0) + 1))}
                      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                        <path d="M12 20v-8m0 0V4m0 8h8m-8 0H4" />
                      </svg>
                    </button>
                    <Input
                      id="banner-priority"
                      label="اولویت نمایش"
                      hideLabel
                      inputMode="numeric"
                      value={ensureDigitsForLocale(priority, locale)}
                      onChange={(e) => {
                        setPriority(normalizeAmountDigits(e.target.value).replace(/[^0-9]/g, ""));
                        setFieldErrors((prev) => (prev.priority ? { ...prev, priority: undefined } : prev));
                      }}
                      inputClassName={`${FIELD_HEIGHT_CLASS} text-center ${
                        fieldErrors.priority ? "border-red-500 focus:border-red-500" : ""
                      }`}
                      className="min-w-0 flex-1"
                    />
                    <button
                      type="button"
                      aria-label="کاهش اولویت"
                      onClick={() => setPriority(String(Math.max(0, (Number(priority) || 0) - 1)))}
                      className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-zinc-600 transition hover:border-orange-300/60 hover:text-orange-400 dark:border-white/10 dark:bg-zinc-800 dark:text-gray-300"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={2} aria-hidden="true">
                        <path d="M20 12H4" />
                      </svg>
                    </button>
                  </div>
                  {fieldErrors.priority ? (
                    <p className="mt-1 text-[11px] text-red-500" role="alert">
                      {fieldErrors.priority}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-zinc-500 dark:text-gray-400">
                      عدد کمتر، زودتر نمایش داده می‌شود.
                    </p>
                  )}
                </div>

                <div className={LABEL_TO_FIELD_CLASS}>
                  <span className={FORM_FIELD_LABEL_CLASS}>وضعیت نمایش</span>
                  {/* هم‌استایل با سوییچ «فروش اعتباری» در فرم محصول */}
                  <button
                    type="button"
                    onClick={() => setIsActive((v) => !v)}
                    aria-pressed={isActive}
                    className={`flex ${FIELD_HEIGHT_CLASS} w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 transition-colors ${
                      isActive
                        ? "border-orange-300 bg-orange-300/10 dark:border-orange-500/30 dark:bg-orange-500/10"
                        : "border-gray-100 bg-gray-50/60 dark:border-white/10 dark:bg-zinc-800/40"
                    }`}
                  >
                    <span className="min-w-0 truncate text-xs font-dana-demibold text-zinc-700 dark:text-white">
                      {isActive ? "فعال — در فروشگاه دیده می‌شود" : "غیرفعال — مخفی"}
                    </span>
                    <span
                      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                        isActive ? "bg-orange-400" : "bg-gray-300 dark:bg-zinc-600"
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${
                          isActive ? "left-0.5" : "right-0.5"
                        }`}
                      />
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                <div className={LABEL_TO_FIELD_CLASS}>
                  <Input
                    id="banner-title"
                    label={`عنوان${formLocale === "fa" ? " *" : ""}`}
                    dir={formLocale === "en" ? "ltr" : "rtl"}
                    value={translations[formLocale].title}
                    onChange={(e) => patchTranslation(formLocale, { title: e.target.value })}
                    inputClassName={FIELD_HEIGHT_CLASS}
                    error={fieldErrors.title}
                    inlineError
                    onErrorDismiss={() => setFieldErrors((prev) => ({ ...prev, title: undefined }))}
                  />
                </div>
                <div className={LABEL_TO_FIELD_CLASS}>
                  <Input
                    label="متن دکمه"
                    dir={formLocale === "en" ? "ltr" : "rtl"}
                    value={translations[formLocale].buttonText}
                    onChange={(e) => patchTranslation(formLocale, { buttonText: e.target.value })}
                    inputClassName={FIELD_HEIGHT_CLASS}
                  />
                </div>
                <div className={LABEL_TO_FIELD_CLASS}>
                  <Input
                    label="لینک دکمه"
                    dir="ltr"
                    value={buttonLink}
                    onChange={(e) => setButtonLink(e.target.value)}
                    placeholder="/products یا https://…"
                    inputClassName={FIELD_HEIGHT_CLASS}
                  />
                </div>
                <IconPicker
                  label="آیکون دکمه (اختیاری)"
                  value={buttonIcon}
                  onChange={setButtonIcon}
                />
              </div>
              <div className={LABEL_TO_FIELD_CLASS}>
                <label className={FORM_FIELD_LABEL_CLASS}>توضیحات</label>
                <textarea
                  value={translations[formLocale].description}
                  onChange={(e) => patchTranslation(formLocale, { description: e.target.value })}
                  rows={3}
                  dir={formLocale === "en" ? "ltr" : "rtl"}
                  className={TEXTAREA_CLASS}
                />
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className={TAB_SCROLL_CLASS}>
              <p className="text-xs text-zinc-500 dark:text-gray-400">
                تصویر بنر — JPG، PNG، WebP یا AVIF، حداکثر ۵ مگابایت. ابعاد پیشنهادی اسلایدر: ۱۴۴۰×۴۴۰.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) {
                    setFieldErrors((prev) => ({ ...prev, image: undefined }));
                    void imageUpload.pick(file);
                  }
                }}
              />
              <div
                className={`${IMAGE_BOX_CLASS} ${
                  fieldErrors.image ? "border-red-500 dark:border-red-500" : ""
                }`}
              >
                {imageSrc ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageSrc}
                      alt="پیش‌نمایش بنر"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    {imageUpload.busy && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-xs font-dana text-white">
                        در حال آماده‌سازی…
                      </div>
                    )}
                    <button
                      type="button"
                      className={`${SMALL_ACTION_CLASS} absolute left-2 top-2 bg-white/90 dark:bg-zinc-900/90`}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={imageUpload.busy}
                    >
                      تعویض
                    </button>
                    {imageUpload.preview && (
                      <button
                        type="button"
                        aria-label="حذف تصویر انتخاب‌شده"
                        title="حذف تصویر انتخاب‌شده"
                        onClick={() => imageUpload.clear()}
                        disabled={imageUpload.busy}
                        className={`${ADMIN_IMAGE_DELETE_BADGE_CLASS} right-1 top-1`}
                      >
                        <Icon name="x-mark" className="h-3 w-3" />
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label="افزودن تصویر بنر"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 p-4 text-center hover:bg-gray-50 dark:hover:bg-white/5"
                  >
                    <span className={ADMIN_ADD_CIRCLE_CLASS}>
                      <Icon name="plus" className="h-5 w-5 shrink-0" />
                    </span>
                    <span className="text-sm font-dana text-zinc-700 dark:text-white">تصویر بنر</span>
                    <span
                      className={`text-xs font-dana ${
                        fieldErrors.image ? "text-red-500" : "text-gray-500"
                      }`}
                    >
                      {fieldErrors.image ?? "الزامی هنگام ایجاد"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}


          <div className="shrink-0 space-y-2 border-t border-gray-100 pt-3 dark:border-white/10">
            {serverError && <p className="text-xs font-dana text-red-500">{serverError}</p>}
            {/* دو دکمه: هر کدام 6fr از 12fr عرض */}
            <div className={activeTab === 1 ? "flex gap-2" : "grid grid-cols-[6fr_6fr] gap-2"}>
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
                  onClick={goToNextTab}
                  className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center`}
                >
                  مرحله بعد
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={pending || imageUpload.busy}
                  className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center disabled:opacity-60`}
                >
                  {pending ? "در حال ذخیره…" : submitLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
