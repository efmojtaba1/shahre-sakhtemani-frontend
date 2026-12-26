"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SaveIcon } from "@/components/atoms/icons/SaveIcon";
import { Icon } from "@/components/atoms/Icon";
import { AdminImagePreviewModal } from "@/components/molecules/admin/AdminImagePreviewModal";
import { Input } from "@/components/atoms/Input";
import { MoneyInput } from "@/components/atoms/MoneyInput";
import { Textarea } from "@/components/atoms/Textarea";
import { TextareaScrollbarRail } from "@/components/atoms/TextareaScrollbarRail";
import { SearchableMultiSelect } from "@/components/molecules/SearchableMultiSelect";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { SelectMenu } from "@/components/molecules/SelectMenu";
import { normalizeFixedAttributeValues } from "@/lib/admin-fixed-attribute-values";
import { shippingClassAllowsMethodType } from "@/lib/product-shipping-class";
import {
  ensureDigitsForLocale,
  formatAmountDigits,
  formatIntegerDigits,
  normalizeAmountDigits,
} from "@/lib/i18n/format";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import {
  useAdminProduct,
  useCreateAdminProduct,
  useUpdateAdminProduct,
} from "@/hooks/queries/use-admin-products";
import {
  useCatalogReadiness,
  useCategoryCatalogConfig,
  useAdminPackagingTypes,
  useCreatePackagingType,
  useUpdatePackagingType,
  useDeletePackagingType,
} from "@/hooks/queries/use-admin-catalog-crud";
import { useSelectableShippingMethods } from "@/hooks/queries/use-admin-shipping";
import { useIsMobileView } from "@/hooks/use-is-mobile-view";
import { appToast } from "@/lib/toast";
import { useAdminCatalog } from "@/hooks/queries/use-admin-panel";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { AdminProductPackagingModal } from "./AdminProductPackagingModal";
import { flattenCategoryOptions } from "@/lib/admin-category-tree";
import type { MockAttributeValueRow } from "@/data/mock-panel-data";
import type { Category } from "@/types/models";
import type { AdminProductDetail } from "@/types/admin-product";
import { AdminCatalogPrerequisites } from "@/components/organisms/admin/AdminCatalogPrerequisites";
import { AdminProductShippingMapOverlay } from "@/components/organisms/admin/AdminProductShippingMapOverlay";
import {
  formatShippingMapZoneSummary,
  isValidShippingMapZone,
} from "@/lib/admin-shipping-map-zone";
import type {
  AdminProductShippingMapZone,
  AdminProductVariantDraft,
  AdminLengthUnit,
  AdminWeightUnit,
} from "@/types/admin-product-catalog";
import { deleteImage, uploadImage } from "@/lib/upload/client";
import { prepareImageForUpload } from "@/lib/upload/prepare-image-client";
import { ProductFormDraft, saveProductDraft, loadProductDraft, clearProductDraft } from "./product-form/product-draft";
import { GalleryImage, isBlobUrl, isRemotePersistedUrl, isPersistedImageUrl, productImageUrls } from "./product-form/gallery-utils";
import { PRODUCT_DESCRIPTION_TEXTAREA_CLASS, SHIPPING_TAB_CLASS, SCROLL_NO_BAR_CLASS, SHIPPING_SCOPE_OPTION_BASE, SHIPPING_SCOPE_OPTION_ACTIVE, SHIPPING_SCOPE_OPTION_IDLE, PRODUCT_TABS, PRODUCT_TAB_TEXT, SUBMIT_PRODUCT_BUTTON_CLASS } from "./product-form/form-classes";
import { SubmitSummaryRow, TabNavButtons } from "./product-form/FormChrome";
import { newVariantRow, VARIANT_ROW_CLASS, VARIANT_FIELD_CLASS, VARIANT_NARROW_FIELD_CLASS, VARIANT_ATTR_FIELD_CLASS, VARIANT_LABEL_NOWRAP_CLASS, VARIANT_TRASH_CELL_CLASS, VARIANT_NUMERIC_CENTER_CLASS, isVariantRowComplete, getVariantFieldErrors } from "./product-form/variant-utils";
import { ProductImagesSection } from "./product-form/ProductImagesSection";
import { buildCatalogPayload as buildCatalogPayloadFromState } from "./product-form/catalog-payload";
import { addStep, parseStepsText, removeStep, serializeSteps } from "./product-form/order-steps";
import { FORM_FIELD_LABEL_CLASS, LABEL_TO_FIELD_CLASS, PRODUCT_TAB_ACTIVE_CLASS, PRODUCT_TAB_IDLE_CLASS, PRODUCT_FORM_ID, ADMIN_PRODUCT_FORM_STACK_CLASS, FORM_PANEL_CLASS, TAB_CONTENT_CLASS, SPECS_TAB_CLASS } from "./product-form/form-classes";

/**
 * سقف تعداد تصاویر گالری محصول حذف شد تا مثل فرم مقاله هر تعداد تصویر
 * قابل آپلود باشد؛ تنها محدودیت، حجم هر فایل است که در آپلودر اعمال می‌شود.
 */

/**
 * کلید ذخیرهٔ پیش‌نویس فرم محصول در sessionStorage.
 * هر تغییری در فرم بلافاصله ذخیره می‌شود تا اگر کاربر برای هر دلیلی
 * (ویرایش دسته‌بندی، قوانین ارسال، جابه‌جایی منو یا Back مرورگر) از فرم
 * خارج شد و برگشت، همهٔ اطلاعات واردشده — شامل تصاویر آپلودشده،
 * قوانین ارسال و انواع بسته‌بندی — از بین نروند.
 * پیش‌نویس فقط پس از ثبت موفق محصول پاک می‌شود.
 * کلید برای حالت ایجاد (new) و هر محصول ویرایشی جدا است.
 */
/** آیکون دیسکت دکمه‌های ذخیرهٔ فرم محصول (currentColor → هم‌رنگ متن دکمه) */

/** بازگشت به لیست یا بستن نقشه و ادامه ثبت محصول */

/**
 * تب «تصاویر» — چیدمان دو ستونه دقیقاً مثل فرم مقاله:
 * تصویر اصلی سمت راست (باکس بزرگ) و سایر تصاویر سمت چپ در باکس جداگانه
 * با گرید اسکرول‌دار. کلاس‌ها از `AdminImagePair` می‌آیند تا اندازهٔ
 * پیش‌نمایش در هر دو فرم یکی باشد.
 *
 * انتخاب تصویر اصلی: با هاور روی هر تصویر در بخش «سایر تصاویر» دکمهٔ
 * «انتخاب به‌عنوان اصلی» ظاهر می‌شود؛ با کلیک، تصویر با انیمیشن در باکس
 * اصلی می‌نشیند و تصویر اصلی قبلی به گالری برمی‌گردد (با انیمیشن pop).
 */
/** ضریب تبدیل واحد وزن به گرم — مقدار ذخیره‌شده در draft همیشه گرم است */
const WEIGHT_UNIT_FACTOR: Record<AdminWeightUnit, number> = {
  g: 1,
  kg: 1_000,
  t: 1_000_000,
};

const WEIGHT_UNIT_OPTIONS: AdminWeightUnit[] = ["g", "kg", "t"];

const WEIGHT_UNIT_LABEL_KEY: Record<AdminWeightUnit, string> = {
  g: "admin.catalog.weightUnitGram",
  kg: "admin.catalog.weightUnitKilogram",
  t: "admin.catalog.weightUnitTon",
};

/** برچسب کوتاه فارسی واحد وزن که داخل فیلد (تریگر لیست بازشونده) نمایش داده می شود */
const WEIGHT_UNIT_SYMBOL: Record<AdminWeightUnit, string> = {
  g: "گرم",
  kg: "کیلو",
  t: "تن",
};

/** واحد پیشنهادی برای نمایش یک وزن ذخیره‌شده (گرم) */
function inferWeightUnit(grams: number): AdminWeightUnit {
  if (grams >= WEIGHT_UNIT_FACTOR.t) return "t";
  return "kg";
}

/** گرم → عدد نمایشی در واحد انتخاب‌شده (حداکثر سه رقم اعشار) */
function gramsToDisplay(grams: number, unit: AdminWeightUnit): string {
  const value = grams / WEIGHT_UNIT_FACTOR[unit];
  return String(Math.round(value * 1000) / 1000);
}

/** مقدار تایپ‌شده در واحد انتخاب‌شده → گرم؛ فقط رقم و یک جداکنندهٔ اعشار */
function displayToGrams(raw: string, unit: AdminWeightUnit): number {
  const latin = normalizeAmountDigits(raw)
    .replace(/٫/g, ".")
    .replace(/[^\d.]/g, "");
  const dot = latin.indexOf(".");
  const clean =
    dot === -1
      ? latin
      : latin.slice(0, dot + 1) + latin.slice(dot + 1).replace(/\./g, "");
  const value = Number.parseFloat(clean);
  return Number.isFinite(value)
    ? Math.round(value * WEIGHT_UNIT_FACTOR[unit])
    : 0;
}

/** ضریب تبدیل واحد ابعاد به سانتی‌متر — مقدار ذخیره‌شده در draft همیشه سانتی‌متر است */
const LENGTH_UNIT_FACTOR: Record<AdminLengthUnit, number> = {
  cm: 1,
  m: 100,
};

const LENGTH_UNIT_OPTIONS: AdminLengthUnit[] = ["cm", "m"];

const LENGTH_UNIT_LABEL_KEY: Record<AdminLengthUnit, string> = {
  cm: "admin.catalog.lengthUnitCentimeter",
  m: "admin.catalog.lengthUnitMeter",
};

/** برچسب کوتاه فارسی واحد ابعاد که داخل فیلد (تریگر لیست بازشونده) نمایش داده می شود */
const LENGTH_UNIT_SYMBOL: Record<AdminLengthUnit, string> = {
  cm: "سانت",
  m: "متر",
};

/** پهنای رزرو شده برای چیپ واحد داخل فیلد (px) — عدد در مرکز فضای بین لبه و واحد می نشیند */
const UNIT_CHIP_RESERVE_PX = 56;
/** فاصله لبه مقابل چیپ (px) */
const UNIT_CHIP_EDGE_PX = 4;

/** پدینگ افقی فیلد دارای چیپ واحد: سمت چیپ رزرو می شود تا متن وسط همان فضا بیفتد */
function unitChipFieldStyle(localeDir: "rtl" | "ltr"): CSSProperties {
  return localeDir === "rtl"
    ? { paddingLeft: UNIT_CHIP_RESERVE_PX, paddingRight: UNIT_CHIP_EDGE_PX }
    : { paddingRight: UNIT_CHIP_RESERVE_PX, paddingLeft: UNIT_CHIP_EDGE_PX };
}

/** سانتی‌متر → عدد نمایشی در واحد انتخاب‌شده (حداکثر دو رقم اعشار) */
function cmToDisplay(cm: number, unit: AdminLengthUnit): string {
  const value = cm / LENGTH_UNIT_FACTOR[unit];
  return String(Math.round(value * 100) / 100);
}

/** مقدار تایپ‌شده در واحد انتخاب‌شده → سانتی‌متر صحیح؛ فقط رقم و یک جداکنندهٔ اعشار */
function displayToCm(raw: string, unit: AdminLengthUnit): number | null {
  const latin = normalizeAmountDigits(raw)
    .replace(/٫/g, ".")
    .replace(/[^\d.]/g, "");
  const dot = latin.indexOf(".");
  const clean =
    dot === -1
      ? latin
      : latin.slice(0, dot + 1) + latin.slice(dot + 1).replace(/\./g, "");
  const value = Number.parseFloat(clean);
  return Number.isFinite(value)
    ? Math.round(value * LENGTH_UNIT_FACTOR[unit])
    : null;
}

interface AdminProductFormProps {
  mode: "create" | "edit";
  productId?: string;
  /** از پنل والد — جلوگیری از fetch تکراری */
  product?: AdminProductDetail | null;
  /** وضعیت باز بودن انتخابگر نقشه (کنترل از والد برای دکمه بالای صفحه) */
  mapPickerOpen?: boolean;
  onMapPickerOpenChange?: (open: boolean) => void;
  /** گزارش وضعیت دکمهٔ ذخیرهٔ هدر (غیرفعال/در حال ذخیره) به پنل والد */
  onSaveStateChange?: (state: { disabled: boolean; pending: boolean }) => void;
  /** ریشه پنل (بوردر کلی): نقشه داخل همین ریشه رندر می شود تا کل فضای آن را بگیرد */
  overlayHostRef?: RefObject<HTMLElement | null>;
}

export function AdminProductForm({
  mode,
  productId = "",
  product: productProp,
  mapPickerOpen: mapPickerOpenProp,
  onMapPickerOpenChange,
  onSaveStateChange,
  overlayHostRef,
}: AdminProductFormProps) {
  const isEdit = mode === "edit";
  const isMobileView = useIsMobileView();
  const { t, locale, dir } = useLocale();
  const { unitVars } = useCurrency();
  const router = useRouter();
  /** اسکرول افقی ردیف‌های تنوع در موبایل — فلش‌های کنار لیبل بخش تنوع‌ها */
  const variantHScrollRef = useRef<HTMLDivElement>(null);
  function scrollVariantRows(direction: 1 | -1) {
    const el = variantHScrollRef.current;
    if (!el) return;
    // در RTL محتوای «بعدی» سمت چپ است و scrollLeft منفی می‌شود
    const sign = dir === "rtl" ? -1 : 1;
    el.scrollBy({ left: direction * sign * 220, behavior: "smooth" });
  }
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // scope پیش‌نویس: «new» برای ایجاد، آی‌دی محصول برای ویرایش
  const draftScope = isEdit ? productId : "new";
  const draftRestoreRef = useRef<ProductFormDraft | null>(null);
  const create = useCreateAdminProduct();
  const update = useUpdateAdminProduct(productId);
  const { data: readiness, isLoading: readinessLoading } =
    useCatalogReadiness();
  const { data: selectableMethods = [] } = useSelectableShippingMethods();
  const { data: packagingTypes = [] } = useAdminPackagingTypes();
  const createPackagingType = useCreatePackagingType();
  const updatePackagingType = useUpdatePackagingType();
  const deletePackagingType = useDeletePackagingType();
  const catalogFormLocked =
    !isEdit && (readinessLoading || !readiness?.ready);
  const { data: fetchedProduct, isLoading: productLoading } = useAdminProduct(
    isEdit && !productProp ? productId : ""
  );
  const product = productProp ?? fetchedProduct ?? null;

  const { data: tree = [] } = useAdminCatalog<Category>(
    queryKeys.admin.categories(),
    "/backend/admin/categories"
  );

  const hydratedRef = useRef(false);
  const gallerySyncedProductIdRef = useRef<string | null>(null);

  // ── بازیابی پیش‌نویس (یک‌بار، قبل از تعریف stateها) ──
  // اگر کاربر از این فرم به صفحهٔ ویرایش دسته‌بندی رفته و برگشته باشد،
  // انتخاب‌های قبلی‌اش را قبل از رندر بازیابی می‌کنیم.
  if (!draftRestoreRef.current) {
    draftRestoreRef.current = loadProductDraft(draftScope);
  }
  const restoredDraft = draftRestoreRef.current;

  const [name, setName] = useState(restoredDraft?.name ?? "");
  /** خطای داخل خود فیلد نام محصول (تب مشخصات) — مثل چک اوت، نه توست */
  const [nameError, setNameError] = useState<string | null>(null);
  const [description, setDescription] = useState(
    restoredDraft?.description ?? ""
  );
  // گالری از پیش‌نویس بازیابی می‌شود — تصاویر بلافاصله پس از انتخاب آپلود
  // می‌شوند، پس آدرس پایدارشان (persistedUrl) در پیش‌نویس می‌ماند و پس از
  // بازگشت به فرم دوباره نمایش داده می‌شوند. فایل‌های هنوز آپلودنشده
  // (blob) در پیش‌نویس ذخیره نمی‌شوند و قابل بازیابی نیستند.
  const [galleryImages, setGalleryImages] = useState<GalleryImage[]>(() =>
    (restoredDraft?.gallery ?? []).map((g) => ({
      id: g.id,
      url: g.persistedUrl ?? g.url,
      persistedUrl: g.persistedUrl,
      alt: g.alt,
    }))
  );
  const [mainImageIndex, setMainImageIndex] = useState(() => {
    const count = restoredDraft?.gallery.length ?? 0;
    const idx = restoredDraft?.mainImageIndex ?? 0;
    return count > 0 ? Math.min(Math.max(idx, 0), count - 1) : 0;
  });
  const [previewImageSrc, setPreviewImageSrc] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  /** ذخیره‌سازی گالری (حذف/جابه‌جایی/آپلود) با همان mutation ویرایش انجام می‌شود؛
   *  این فلگ باعث می‌شود لودینگ آن در دکمهٔ ذخیره دیده نشود و فقط روی تصویر باشد. */
  const [galleryPersisting, setGalleryPersisting] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [categoryId, setCategoryId] = useState<number | null>(
    restoredDraft?.categoryId ?? null
  );
  const [fixedValues, setFixedValues] = useState<Record<number, number[]>>(
    restoredDraft?.fixedValues ?? {}
  );
  const [variants, setVariants] = useState<AdminProductVariantDraft[]>(
    restoredDraft?.variants?.length ? restoredDraft.variants : [newVariantRow()]
  );
  /** شناسهٔ انواع بسته‌بندی انتخاب‌شده برای این محصول */
  const [packagingIds, setPackagingIds] = useState<number[]>(
    restoredDraft?.packagingIds ?? []
  );
  /** نام بسته‌بندی جدید در حال وارد شدن */
  const [newPackagingName, setNewPackagingName] = useState("");
  const [packagingModalOpen, setPackagingModalOpen] = useState(false);
  /** ویرایش/حذف نوع بسته‌بندی از داخل همان مودال */
  const [editingPackagingId, setEditingPackagingId] = useState<number | null>(null);
  const [editingPackagingName, setEditingPackagingName] = useState("");
  const [deletingPackagingId, setDeletingPackagingId] = useState<number | null>(null);
  // قوانین ارسالِ قابل انتخاب (از فرم «قوانین ارسال»)
  // شناسه روش‌های ارسال انتخاب‌شده (shipping_methods.id — نه قوانین مسیر)
  const [shippingRuleIds, setShippingRuleIds] = useState<number[]>(
    restoredDraft?.shippingRuleIds ?? []
  );
  // کلاس ارسال — تعیین می‌کند چه روش‌هایی برای این کالا منطقی است
  const [shippingClass, setShippingClass] = useState<
    "" | "light" | "heavy" | "bulky" | "pickup_only"
  >("");
  // گزینه‌های کلاس ارسال — فیلد لیست پایین‌افتادنی (SearchableSelect)
  const shippingClassOptions = [
    { id: "", name: t("admin.catalog.shippingClassNone") },
    { id: "light", name: t("admin.catalog.shippingClassLight") },
    { id: "heavy", name: t("admin.catalog.shippingClassHeavy") },
    { id: "bulky", name: t("admin.catalog.shippingClassBulky") },
    { id: "pickup_only", name: t("admin.catalog.shippingClassPickupOnly") },
  ];
  // روش‌های مجاز بر اساس کلاس ارسال انتخاب‌شده (آینهٔ بک‌اند)؛ null = بدون محدودیت
  const allowedShippingRuleIds = useMemo(() => {
    if (!shippingClass || selectableMethods.length === 0) return null;
    return new Set(
      selectableMethods
        .filter((m) => shippingClassAllowsMethodType(shippingClass, m.type))
        .map((m) => m.id)
    );
  }, [shippingClass, selectableMethods]);
  // انتخاب‌های مؤثر: روش‌هایی که با کلاس فعلی سازگارند (بقیه در state می‌مانند تا
  // با برگشت کلاس دوباره ظاهر شوند ولی ارسال/خلاصه نمی‌شوند)
  const activeShippingRuleIds = allowedShippingRuleIds
    ? shippingRuleIds.filter((id) => allowedShippingRuleIds.has(id))
    : shippingRuleIds;
  const [shippingScope, setShippingScope] = useState<"iran_all" | "map">(
    restoredDraft?.shippingScope ?? "iran_all"
  );
  const [shippingMapZone, setShippingMapZone] =
    useState<AdminProductShippingMapZone | null>(
      restoredDraft?.shippingMapZone ?? null
    );
  const [mapPickerOpenInternal, setMapPickerOpenInternal] = useState(false);
  const mapPickerOpen = mapPickerOpenProp ?? mapPickerOpenInternal;
  // ریشه پنل والد؛ اگر نبود نقشه همان جای فرم باز می شود
  const mapPortalHost = overlayHostRef?.current ?? null;
  const setMapPickerOpen = useCallback(
    (open: boolean) => {
      if (mapPickerOpenProp === undefined) setMapPickerOpenInternal(open);
      onMapPickerOpenChange?.(open);
    },
    [mapPickerOpenProp, onMapPickerOpenChange]
  );
  const [saleType, setSaleType] = useState<"retail" | "wholesale">(
    restoredDraft?.saleType ?? "retail"
  );
  const [stepsText, setStepsText] = useState(restoredDraft?.stepsText ?? ""); // «۲۴، ۴۸، ۹۶» — جداکننده فارسی/انگلیسی
  // ورود یکی‌یکیِ مقادیر قابل سفارش (باکس + دکمه «افزودن»)
  const [stepInput, setStepInput] = useState("");
  const [creditSale, setCreditSale] = useState(
    restoredDraft?.creditSale ?? false
  );

  const steps = useMemo(() => parseStepsText(stepsText), [stepsText]);

  // افزودن یک مقدار قابل سفارش از طریق باکس جداگانه
  function handleAddStep() {
    const next = addStep(steps, stepInput);
    if (!next) return;
    setStepsText(serializeSteps(next));
    setStepInput("");
  }

  // حذف یکی از مقادیر قابل سفارش
  function handleRemoveStep(value: number) {
    setStepsText(serializeSteps(removeStep(steps, value)));
  }

  const [activeTab, setActiveTab] = useState(() => {
    // در ناوبری کلاینت-side، searchParams در اولین رندر مقدار درست را دارد
    // (برخلاف window.location.search که ممکن است هنوز آپدیت نشده باشد و
    // باعث فلش زدن به تب اول شود). اما اگر پیش‌نویسی موجود است (بازگشت از
    // ویرایش دسته‌بندی) تب همان‌جا حفظ می‌شود.
    const draftTab = restoredDraft?.activeTab;
    if (draftTab && draftTab >= 1 && draftTab <= 5) return draftTab;
    const tab = searchParams.get("tab");
    const n = tab ? Number(tab) : NaN;
    return Number.isFinite(n) && n >= 1 && n <= 5 ? n : 1;
  });
  // همگام‌سازی تب فعال با پارامتر ?tab= URL — هنگام بازگشت از صفحهٔ ویرایش
  // دسته‌بندی (دکمهٔ «ادامه ویرایش محصول») تب درست بازیابی شود.
  // useState initializer فقط در mount اول اجرا می‌شود و در ناوبری کلاینت-side
  // ممکن است دیر اجرا شود یا اصلاً اجرا نشود؛ تغییر مقدار tab در فاز رندر
  // بررسی و اعمال می‌شود (adjust state during render، بدون effect).
  const tabParam = searchParams.get("tab");
  const tabParamNum = tabParam ? Number(tabParam) : NaN;
  const validTabParam =
    Number.isFinite(tabParamNum) && tabParamNum >= 1 && tabParamNum <= 5
      ? tabParamNum
      : null;
  const [prevValidTabParam, setPrevValidTabParam] = useState<number | null>(
    null,
  );
  if (validTabParam !== prevValidTabParam) {
    setPrevValidTabParam(validTabParam);
    if (validTabParam !== null) {
      setActiveTab(validTabParam);
    }
  }

  // اسکرول خودکار تب فعال به داخل ناحیهٔ قابل‌دیدن نوار تب‌ها
  // (نوار تب‌ها horizontally scrollable است تا متن کامل هر تب دیده شود).
  const activeTabRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeTabRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [activeTab]);

  const [showPendingVariantErrors, setShowPendingVariantErrors] =
    useState(false);
  const categoryOptions = useMemo(
    () =>
      flattenCategoryOptions(tree).map((c) => ({
        id: c.id,
        name: c.name,
      })),
    [tree]
  );

  const { data: catalogConfig, isLoading: configLoading } =
    useCategoryCatalogConfig(categoryId);

  const revokeBlobUrls = useCallback((items: GalleryImage[]) => {
    items.forEach((p) => {
      if (isBlobUrl(p.url)) URL.revokeObjectURL(p.url);
    });
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    hydratedRef.current = false;
    gallerySyncedProductIdRef.current = null;
  }, [productId, isEdit]);

  useEffect(() => {
    if (!isEdit || !product || hydratedRef.current) return;
    // اگر پیش‌نویسی برای این محصول ذخیره شده (بازگشت از ویرایش دسته‌بندی)،
    // مقادیر کاربر را بازنویسی نمی‌کنیم — فقط تنظیماتی که از سرور می‌آیند
    // و کاربر در این فرم تغییر نمی‌دهد (گالری) همگام می‌شوند.
    const skipFieldHydration = draftRestoreRef.current !== null;
    const extra = product.catalog_extra;
    if (!skipFieldHydration) {
      setName(extra?.name ?? product.name);
      setDescription(extra?.description ?? "");
      setSaleType(product.type === "wholesale" ? "wholesale" : "retail");
      setStepsText((product.wholesale_steps ?? []).join("، "));
      setCreditSale(Boolean(product.is_credit_sale));
      setCategoryId(
        extra?.category_id ??
          (product as { category?: { id?: number } }).category?.id ??
          product.category_id ??
          null
      );
    } else {
      setCategoryId(
        restoredDraft?.categoryId ??
          extra?.category_id ??
          (product as { category?: { id?: number } }).category?.id ??
          product.category_id ??
          null
      );
    }
    setFixedValues(
      skipFieldHydration
        ? (restoredDraft?.fixedValues ?? {})
        : normalizeFixedAttributeValues(extra?.fixed_attribute_values)
    );
    setVariants(
      skipFieldHydration
        ? (restoredDraft?.variants?.length
            ? restoredDraft.variants.map((v) => ({
                ...v,
                weight_unit:
                  v.weight_unit ?? inferWeightUnit(Number(v.weight ?? 0)),
                length_unit: v.length_unit ?? "cm",
              }))
            : [newVariantRow()])
        : extra?.variants?.length
          ? extra.variants.map((v) => ({
              ...v,
              weight_unit:
                v.weight_unit ?? inferWeightUnit(Number(v.weight ?? 0)),
              length_unit: v.length_unit ?? "cm",
            }))
          : (() => {
            // بک‌اند product تخت ندارد؛ از variations/price_summary بساز
            const vars = (product.variations ?? []) as Array<{
              sku?: string;
              price?: number;
              credit_price?: number | null;
              wholesale_price?: number | null;
              cost_price?: number | null;
              final_price?: number;
              quantity?: number;
              reorder_point?: number;
              weight?: number;
              length_cm?: number | null;
              width_cm?: number | null;
              height_cm?: number | null;
            }>;
            if (vars.length) {
              return vars.map((v) => ({
                sku: v.sku ?? "",
                price: Number(v.final_price ?? v.price ?? product.price_summary?.currency_toman?.min_price ?? 0) || 0,
                cost_price:
                  v.cost_price != null ? Number(v.cost_price) || null : null,
                credit_price:
                  v.credit_price != null
                    ? Number(v.credit_price) || null
                    : null,
                wholesale_price:
                  v.wholesale_price != null
                    ? Number(v.wholesale_price) || null
                    : null,
                stock: Number(v.quantity ?? product.stock ?? 0) || 0,
                reorder_point: Number(v.reorder_point ?? 0) || 0,
                weight: Number(v.weight ?? 0) || 0,
                weight_unit: inferWeightUnit(Number(v.weight ?? 0)),
                length_unit: "cm",
                length_cm: v.length_cm != null ? Number(v.length_cm) || null : null,
                width_cm: v.width_cm != null ? Number(v.width_cm) || null : null,
                height_cm: v.height_cm != null ? Number(v.height_cm) || null : null,
                attribute_values: {},
              }));
            }
            return [
              {
                sku: product.sku ?? "",
                price: Number(product.price ?? product.price_summary?.currency_toman?.min_price ?? 0) || 0,
                credit_price: product.credit_price != null ? Number(product.credit_price) || null : null,
                stock: Number(product.stock ?? product.price_summary?.total_quantity ?? 0) || 0,
                attribute_values: {},
              },
            ];
          })()
    );
    if (extra?.shipping && !draftRestoreRef.current) {
      // کلید جدید shipping_method_ids؛ کلید قدیمی shipping_rule_ids به جدول مرده
      // admin_shipping_rules اشاره داشت و شناسه‌هایش با روش‌های واقعی قاطی می‌شد.
      const savedMethodIds = Array.isArray(extra.shipping.shipping_method_ids)
        ? extra.shipping.shipping_method_ids
        : [];
      setShippingRuleIds(savedMethodIds.filter((n) => typeof n === "number"));
      const loadedPackaging = extra.shipping.packaging_type;
      setPackagingIds(
        Array.isArray(loadedPackaging)
          ? loadedPackaging.filter((n) => typeof n === "number")
          : []
      );
      setShippingClass(
        (product as { shipping_class?: string | null })?.shipping_class as
          | "" | "light" | "heavy" | "bulky" | "pickup_only"
          | undefined ?? ""
      );
      setShippingScope(extra.shipping.scope);
      setShippingMapZone(extra.shipping.map_zone ?? null);
    }
    hydratedRef.current = true;
  }, [
    isEdit,
    product,
    restoredDraft?.categoryId,
    restoredDraft?.fixedValues,
    restoredDraft?.variants,
    restoredDraft?.saleType,
    restoredDraft?.stepsText,
    restoredDraft?.creditSale,
  ]);

  useEffect(() => {
    if (!isEdit || !product) return;
    // برگشت از پیش‌نویس: گالریِ کاربر (شامل حذف‌ها/اضافه‌ها) از پیش‌نویس
    // بازیابی شده و نباید با گالری سرور بازنویسی شود.
    if (draftRestoreRef.current) return;
    if (gallerySyncedProductIdRef.current === productId) return;
    gallerySyncedProductIdRef.current = productId;

    const serverUrls = productImageUrls(product.catalog_extra, product.main_image);
    const serverAlts = product.catalog_extra?.image_alts ?? [];
    setGalleryImages((prev) => {
      revokeBlobUrls(prev);
      return serverUrls.map((url, i) => ({ id: url, url, alt: serverAlts[i] ?? "" }));
    });
    const idx = product.catalog_extra?.main_image_index ?? 0;
    setMainImageIndex(
      serverUrls.length ? Math.min(idx, serverUrls.length - 1) : 0
    );
  }, [isEdit, product, productId, revokeBlobUrls]);

  useEffect(() => {
    if (isEdit) return;
    // فقط وقتی دسته واقعاً عوض می‌شود (نه در برگشت از پیش‌نویس) تنوع‌ها را ریست کن
    if (restoredDraft?.categoryId === categoryId) return;
    setFixedValues({});
    setVariants([newVariantRow()]);
    setShowPendingVariantErrors(false);
  }, [categoryId, isEdit, restoredDraft?.categoryId]);

  const galleryImagesRef = useRef(galleryImages);
  galleryImagesRef.current = galleryImages;
  const mainImageIndexRef = useRef(mainImageIndex);
  mainImageIndexRef.current = mainImageIndex;

  // ── ذخیرهٔ مداوم پیش‌نویس ──
  // هر تغییر بلافاصله در sessionStorage می‌نشیند تا هر خروجی از فرم
  // (ویرایش دسته‌بندی، قوانین ارسال، منوی ادمین یا Back مرورگر) و بازگشت،
  // هیچ اطلاعاتی را از بین نبرد. در حالت ویرایش تا hydrate شدن از سرور
  // صبر می‌کنیم تا مقادیر خالی به‌عنوان پیش‌نویس ثبت نشوند؛ اگر پیش‌نویسی
  // بازیابی شده باشد از همان لحظهٔ mount نگه داشته می‌شود. پس از ثبت موفق
  // (draftDisabledRef) پیش‌نویس پاک و دیگر بازنویسی نمی‌شود.
  const draftDisabledRef = useRef(false);
  useEffect(() => {
    if (draftDisabledRef.current) return;
    if (isEdit && !hydratedRef.current && !draftRestoreRef.current) return;
    saveProductDraft(draftScope, {
      name,
      description,
      saleType,
      creditSale,
      stepsText,
      categoryId,
      fixedValues,
      variants,
      activeTab,
      gallery: galleryImages
        .filter(
          (p) => !p.uploading && isPersistedImageUrl(p.persistedUrl ?? p.url)
        )
        .map((p) => ({
          id: p.id,
          url: p.persistedUrl ?? p.url,
          persistedUrl: p.persistedUrl,
          alt: p.alt,
        })),
      mainImageIndex,
      packagingIds,
      shippingRuleIds,
      shippingScope,
      shippingMapZone,
    });
  }, [
    draftScope,
    isEdit,
    name,
    description,
    saleType,
    creditSale,
    stepsText,
    categoryId,
    fixedValues,
    variants,
    activeTab,
    galleryImages,
    mainImageIndex,
    packagingIds,
    shippingRuleIds,
    shippingScope,
    shippingMapZone,
  ]);

  useEffect(() => {
    return () => revokeBlobUrls(galleryImagesRef.current);
  }, [revokeBlobUrls]);

  async function uploadGalleryItem(item: GalleryImage, file: File) {
    try {
      const prepared = await prepareImageForUpload(file, item.url);
      if (prepared.previewUrl !== item.url) {
        setGalleryImages((prev) =>
          prev.map((p) =>
            p.id === item.id
              ? { ...p, url: prepared.previewUrl, file: prepared.file }
              : p
          )
        );
      } else {
        setGalleryImages((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, file: prepared.file } : p
          )
        );
      }

      const result = await uploadImage({
        file: prepared.file,
        category: "products",
        originalWidth: prepared.originalWidth,
      });

      if (!result.success) {
        appToast.error(result.error);
        setGalleryImages((prev) => {
          const target = prev.find((p) => p.id === item.id);
          if (target && isBlobUrl(target.url)) URL.revokeObjectURL(target.url);
          return prev.filter((p) => p.id !== item.id);
        });
        return;
      }

      const isRemote = isRemotePersistedUrl(result.url);
      // به‌روزرسانی تابعی (functional) و نه از روی ref: با تعداد نامحدود
      // تصویر، چند آپلود موازی هم‌زمان تمام می‌شوند و اگر از لیست کهنه
      // بخوانیم نتیجهٔ یکی از آن‌ها گم می‌شود و در حالت «در حال آپلود» می‌ماند.
      setGalleryImages((prev) =>
        prev.map((p) => {
          if (p.id !== item.id) return p;
          if (isRemote && isBlobUrl(p.url)) {
            URL.revokeObjectURL(p.url);
          }
          return {
            id: result.url,
            url: isRemote ? result.url : p.url,
            persistedUrl: isRemote ? undefined : result.url,
            uploading: false,
            fresh: !isRemote,
            alt: p.alt,
          };
        })
      );
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : t("common.error"));
      setGalleryImages((prev) => {
        const target = prev.find((p) => p.id === item.id);
        if (target && isBlobUrl(target.url)) URL.revokeObjectURL(target.url);
        return prev.filter((p) => p.id !== item.id);
      });
    }
  }

  async function handleImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length || imageUploading) return;

    const placeholders: GalleryImage[] = files.map((file) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      return {
        id,
        url: URL.createObjectURL(file),
        file,
        uploading: true,
        alt: "",
      };
    });

    setImageUploading(true);

    setGalleryImages((prev) => [...prev, ...placeholders]);

    await Promise.all(
      placeholders.map((item, index) => uploadGalleryItem(item, files[index]!))
    );
    setImageUploading(false);

    // ذخیره‌سازی یک‌بار و پس از پایان همهٔ آپلودها — نه به ازای هر تصویر.
    // یک فریم صبر می‌کنیم تا state تازه کامیت شود و ref به‌روز باشد.
    if (isEdit && product) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );
      await persistGalleryToDatabase(
        galleryImagesRef.current,
        mainImageIndexRef.current
      );
    }
  }

  /**
   * تبدیل گالری فرم به آدرس‌های پایدار + متن جایگزین هر تصویر.
   * خروجی «آرایه‌های موازی» است: alts[i] متعلق به urls[i] است و در
   * catalog_extra.image_alts ذخیره می‌شود.
   */
  async function resolveGalleryUrls(): Promise<{
    urls: string[];
    alts: string[];
  }> {
    const urls: string[] = [];
    const alts: string[] = [];

    for (const item of galleryImages) {
      let resolved: string | null = null;

      if (item.persistedUrl) {
        resolved = item.persistedUrl;
        if (isBlobUrl(item.url)) URL.revokeObjectURL(item.url);
      } else if (item.file && isBlobUrl(item.url)) {
        const result = await uploadImage({
          file: item.file,
          category: "products",
        });
        if (!result.success) {
          throw new Error(result.error);
        }
        URL.revokeObjectURL(item.url);
        resolved = result.url;
      } else if (isPersistedImageUrl(item.url)) {
        resolved = item.url;
      }

      if (!resolved) continue;
      urls.push(resolved);
      alts.push(item.alt?.trim() ?? "");
    }

    return { urls, alts };
  }

  async function removeGalleryImage(index: number) {
    const removed = galleryImagesRef.current[index];
    if (!removed) return;

    const diskUrl =
      removed.persistedUrl ??
      (isPersistedImageUrl(removed.url) ? removed.url : null);

    if (diskUrl) {
      setGalleryImages((prev) =>
        prev.map((p, i) => (i === index ? { ...p, deleting: true } : p))
      );
      const result = await deleteImage();
      if (!result.success) {
        setGalleryImages((prev) =>
          prev.map((p, i) => (i === index ? { ...p, deleting: false } : p))
        );
        appToast.error(result.error);
        return;
      }
    }

    if (isBlobUrl(removed.url)) URL.revokeObjectURL(removed.url);

    const nextImages = galleryImagesRef.current.filter((_, i) => i !== index);
    const prevMainIdx = mainImageIndexRef.current;
    const nextMainIdx =
      index < prevMainIdx
        ? Math.max(0, prevMainIdx - 1)
        : index === prevMainIdx
          ? 0
          : prevMainIdx;

    setGalleryImages(nextImages);
    setMainImageIndex(nextMainIdx);

    if (isEdit && product) {
      await persistGalleryToDatabase(nextImages, nextMainIdx);
    }
  }

  const valueOptions = useCallback(
    (attrId: number, values: Record<number, MockAttributeValueRow[]>) =>
      (values[attrId] ?? []).map((v) => ({
        id: v.id,
        name: ensureDigitsForLocale(v.label ?? v.value, locale),
      })),
    [locale]
  );

  function updateVariant(
    index: number,
    patch: Partial<AdminProductVariantDraft>
  ) {
    setVariants((rows) =>
      rows.map((r, i) => (i === index ? { ...r, ...patch } : r))
    );
  }

  function setVariantAttr(
    index: number,
    attributeId: number,
    valueId: number | null
  ) {
    setVariants((rows) =>
      rows.map((r, i) => {
        if (i !== index) return r;
        const next = { ...r.attribute_values };
        if (valueId == null) delete next[attributeId];
        else next[attributeId] = valueId;
        return { ...r, attribute_values: next };
      })
    );
  }

  async function persistGalleryToDatabase(
    images: GalleryImage[],
    mainIdx: number
  ) {
    if (!isEdit || !productId || !product) return;

    const kept = images
      .filter((p) => !p.uploading)
      .map((p) => {
        const url = p.persistedUrl ?? (isPersistedImageUrl(p.url) ? p.url : null);
        return url ? { url, alt: p.alt?.trim() ?? "" } : null;
      })
      .filter((k): k is { url: string; alt: string } => !!k);

    const image_urls = kept.map((k) => k.url);
    const image_alts = kept.map((k) => k.alt);

    const safeMainIdx = image_urls.length
      ? Math.min(Math.max(0, mainIdx), image_urls.length - 1)
      : 0;

    const main_image = image_urls[safeMainIdx] ?? image_urls[0] ?? null;

    setGalleryPersisting(true);
    try {
      await update.mutateAsync({
        main_image,
        is_active: product.status === "active",
        catalog_extra: {
          ...(product.catalog_extra ?? buildCatalogPayload(image_urls, safeMainIdx).catalog_extra),
          image_urls,
          image_alts,
          main_image_index: safeMainIdx,
        },
      });
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setGalleryPersisting(false);
    }
  }

  function buildCatalogPayload(
    image_urls: string[],
    mainIdx: number,
    image_alts: string[] = []
  ) {
    return buildCatalogPayloadFromState({
      name,
      description,
      categoryId,
      variants,
      saleType,
      steps,
      creditSale,
      shippingClass,
      shippingRuleIds: activeShippingRuleIds,
      packagingIds,
      shippingScope,
      shippingMapZone,
      fixedValues,
      image_urls,
      image_alts,
      mainIdx,
    });
  }

  function openMapPicker() {
    setShippingScope("map");
    setMapPickerOpen(true);
  }

  /**
   * افزودن نوع بسته‌بندی جدید به سرور و انتخاب آن در فرم
   *
   * توجه: این تابع از داخل مودالی فراخوانی می‌شود که درون <form> اصلی
   * قرار دارد. بنابراین از submit کردن مودال جلوگیری می‌کنیم تا فرم
   * محصول به اشتباه submit نشود.
   */
  function submitNewPackaging() {
    const name = newPackagingName.trim();
    if (!name) return;
    createPackagingType.mutate(
      { name },
      {
        onSuccess: (res) => {
          const created =
            (res as { data?: { id?: number } })?.data?.id ??
            (res as { id?: number })?.id;
          if (typeof created === "number") {
            setPackagingIds((prev) =>
              prev.includes(created) ? prev : [...prev, created]
            );
          }
          setPackagingModalOpen(false);
        },
        onError: () => {
          // مودال باز می‌ماند تا کاربر خطا را ببیند و دوباره تلاش کند
        },
      }
    );
  }

  /** ذخیرهٔ نام جدید نوع بسته‌بندی در حالت ویرایش */
  function submitPackagingEdit() {
    const name = editingPackagingName.trim();
    if (editingPackagingId === null || !name) return;
    updatePackagingType.mutate(
      { id: editingPackagingId, body: { name } },
      {
        onSuccess: () => {
          setEditingPackagingId(null);
          setEditingPackagingName("");
        },
      }
    );
  }

  /** حذف نوع بسته‌بندی و پاک کردن آن از انتخاب‌های محصول */
  function submitPackagingDelete(id: number) {
    deletePackagingType.mutate(id, {
      onSuccess: () => {
        setPackagingIds((prev) => prev.filter((pid) => pid !== id));
        setDeletingPackagingId(null);
      },
    });
  }

  function selectIranShipping() {
    setShippingScope("iran_all");
    setShippingMapZone(null);
    setMapPickerOpen(false);
  }

  const submitInFlightRef = useRef(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitInFlightRef.current) return;
    if (!readiness?.ready) {
      appToast.error(t("admin.catalog.completeSetupFirst"));
      return;
    }
    if (!name.trim()) {
      // خطا داخل خود فیلد نام در تب مشخصات نمایش داده می شود (مثل چک اوت)
      setActiveTab(1);
      setNameError(t("admin.catalog.nameRequired"));
      return;
    }
    if (!categoryId) {
      appToast.error(t("admin.catalog.categoryRequired"));
      return;
    }
    if (saleType === "wholesale" && steps.length === 0) {
      setActiveTab(2);
      appToast.error("برای محصول عمده‌فروشی حداقل یک «مقدار قابل سفارش» وارد کنید.");
      return;
    }
    if (shippingScope === "map" && !isValidShippingMapZone(shippingMapZone)) {
      setActiveTab(4);
      appToast.error(t("admin.catalog.mapScopeRequired"));
      return;
    }
    const primary = variants[0];
    if (!primary?.sku.trim()) {
      appToast.error(t("admin.catalog.skuRequired"));
      return;
    }
    if (galleryImages.some((p) => p.uploading)) {
      appToast.error(t("admin.catalog.imageOptimizingWait"));
      return;
    }

    submitInFlightRef.current = true;
    try {
      setImageUploading(true);
      const { urls: image_urls, alts: image_alts } =
        await resolveGalleryUrls();
      const body = buildCatalogPayload(image_urls, mainImageIndex, image_alts);

      if (isEdit) {
        await update.mutateAsync({
          ...body,
          is_active: product?.status === "active",
        });
        // پیش‌نویس پس از ثبت موفق پاک می‌شود؛ setGalleryImages زیر یک
        // پیش‌نویس تازه هم‌ارز وضعیت ذخیره‌شده می‌سازد تا ویرایش‌های
        // بعدی کاربر هم پیش‌نویس داشته باشند.
        clearProductDraft(draftScope);
        setGalleryImages(
          image_urls.map((url, i) => ({ id: url, url, alt: image_alts[i] }))
        );
        appToast.success(t("admin.productEdit.saved"));
      } else {
        const res = (await create.mutateAsync({
          ...body,
          is_active: true,
        })) as { data?: { id: number } };
        revokeBlobUrls(galleryImages);
        // پیش‌نویس «ایجاد» پس از ثبت موفق پاک می‌شود و تا unmount دیگر
        // بازنویسی نمی‌شود (ناوبری به صفحهٔ ویرایش محصول جدید).
        draftDisabledRef.current = true;
        clearProductDraft(draftScope);
        const id = res.data?.id;
        router.push(id ? `/admin/products/${id}/edit` : "/admin/products");
      }
    } catch (err) {
      appToast.error(err instanceof Error ? err.message : t("common.error"));
    } finally {
      submitInFlightRef.current = false;
      setImageUploading(false);
    }
  }

  const fixedAttrs = useMemo(
    () => catalogConfig?.fixed_attributes ?? [],
    [catalogConfig?.fixed_attributes]
  );
  const variantAttrs = useMemo(
    () => catalogConfig?.variant_attributes ?? [],
    [catalogConfig?.variant_attributes]
  );
  const valueMap = useMemo(
    () => catalogConfig?.values ?? {},
    [catalogConfig?.values]
  );

  const variantAttributesLabel = useMemo(() => {
    if (variantAttrs.length === 0) return "";
    const names = variantAttrs.map((a) => a.name);
    const isFaLike = locale === "fa" || locale === "ar";
    if (!isFaLike) {
      return names.join(", ");
    }
    // قاعدهٔ فارسی: ۱ ویژگی بدون جداکننده، ۲ ویژگی با «و»،
    // ۳ ویژگی و بیشتر: ویرگول با فاصلهٔ دور آن و «و» بین دو مورد آخر
    if (names.length === 1) return names[0];
    if (names.length === 2) return `${names[0]} و ${names[1]}`;
    return `${names.slice(0, -1).join(" ، ")} و ${names[names.length - 1]}`;
  }, [variantAttrs, locale]);

  const variantsSectionLabel = useMemo(() => {
    if (!variantAttributesLabel) {
      return t("admin.catalog.variantsProductLabelFallback");
    }
    return t("admin.catalog.variantsProductLabel", {
      attributes: variantAttributesLabel,
    });
  }, [variantAttributesLabel, t]);

  const pendingVariantIndex = Math.max(0, variants.length - 1);
  const pendingVariantRow = variants[pendingVariantIndex];
  const pendingVariantComplete = useMemo(
    () =>
      pendingVariantRow
        ? isVariantRowComplete(pendingVariantRow, variantAttrs)
        : false,
    [pendingVariantRow, variantAttrs]
  );

  const pendingVariantFieldErrors = useMemo(() => {
    if (!pendingVariantRow) {
      return {
        attrErrors: {} as Record<number, string>,
        sku: undefined,
        price: undefined,
        stock: undefined,
        credit_price: undefined,
        wholesale_price: undefined,
      };
    }
    return getVariantFieldErrors(pendingVariantRow, variantAttrs, {
      select: t("admin.catalog.variantSelectRequired"),
      sku: t("admin.catalog.variantSkuRequired"),
      price: t("admin.catalog.variantPriceRequired"),
      stock: t("admin.catalog.variantStockRequired"),
    });
  }, [pendingVariantRow, variantAttrs, t]);

  // وقتی ردیف در انتظار کامل شد، خطاهایش خودکار پنهان شود
  // (adjust state during render — به‌جای effect).
  const [prevPendingVariantComplete, setPrevPendingVariantComplete] =
    useState(pendingVariantComplete);
  if (pendingVariantComplete !== prevPendingVariantComplete) {
    setPrevPendingVariantComplete(pendingVariantComplete);
    if (pendingVariantComplete) {
      setShowPendingVariantErrors(false);
    }
  }

  function handleAddVariantRow() {
    if (!pendingVariantRow || !pendingVariantComplete) {
      setShowPendingVariantErrors(true);
      return;
    }
    setShowPendingVariantErrors(false);
    setVariants((rows) => [...rows, newVariantRow()]);
  }

  // Enter در نقطه سفارش ردیف آخر: فوکوس به دکمه افزودن تنوع برود —
  // Enter دوباره = افزودن تنوع بعدی بدون برداشتن دست از کیبورد
  const addVariantButtonRef = useRef<HTMLButtonElement>(null);

  function handleReorderPointEnterKey(vi: number, e: React.KeyboardEvent) {
    if (e.key !== "Enter" || vi !== variants.length - 1) return;
    e.preventDefault();
    addVariantButtonRef.current?.focus();
  }

  function handleVariantTrash(index: number) {
    if (variants.length <= 1) {
      setVariants([newVariantRow()]);
      setShowPendingVariantErrors(false);
      return;
    }
    setVariants((rows) => rows.filter((_, i) => i !== index));
  }

  const summaryUnset = t("admin.catalog.summaryNotSet");

  // گزینه‌های قابل تیک زدن از روش‌های ارسال واقعی (همان‌هایی که موتور quote اجرا می‌کند)
  // و سازگار با کلاس ارسال انتخاب‌شده
  const shippingRuleOptions = useMemo(
    () =>
      selectableMethods
        .filter((m) => !allowedShippingRuleIds || allowedShippingRuleIds.has(m.id))
        .map((m) => {
          const parts: string[] = [m.name];
          if (m.max_weight_limit != null) {
            parts.push(`تا ${formatAmountDigits(Number(m.max_weight_limit), locale)} کیلوگرم`);
          }
          if (m.min_base_price != null) {
            parts.push(`از ${formatAmountDigits(Math.round(m.min_base_price), locale)} ${unitVars.unit}`);
          }
          return { id: m.id, name: parts.join(" — ") };
        }),
    [selectableMethods, allowedShippingRuleIds, locale, unitVars.unit]
  );

  const packagingOptions = useMemo(
    () =>
      packagingTypes
        .filter((p) => p.is_active)
        .map((p) => ({ id: p.id, name: p.name })),
    [packagingTypes]
  );

  const selectedCategoryName =
    categoryOptions.find((o) => o.id === categoryId)?.name ?? "";

  // خطوط تنوع‌ها در جمع‌بندی (موبایل و دسکتاپ):
  // «- نام‌ویژگی مقدار نام‌ویژگی‌بعدی مقدار :  قیمت  واحد» — مثل: پاکت ۵۰ کیلو عیار ۴۲۵
  const variantsSummaryLines = useMemo(() => {
    return variants
      .map((row) => {
        const parts = variantAttrs
          .map((attr) => {
            const valId = row.attribute_values[attr.id];
            const valName = valueOptions(attr.id, valueMap).find(
              (o) => o.id === valId
            )?.name;
            return valName ? `${attr.name} ${valName}` : "";
          })
          .filter(Boolean);
        const attrStr = parts.join(" ");
        if (!(row.price > 0)) {
          return attrStr ? `- ${attrStr}` : "";
        }
        // دو فاصله بعد از «:» و قبل از واحد پول با NBSP حفظ می‌شود
        const priceStr = formatAmountDigits(row.price, locale);
        return attrStr
          ? `- ${attrStr} :\u00A0\u00A0${priceStr}\u00A0\u00A0${unitVars.unit}`
          : `- ${priceStr}\u00A0\u00A0${unitVars.unit}`;
      })
      .filter(Boolean);
  }, [variants, variantAttrs, valueMap, locale, unitVars, valueOptions]);

  const descriptionSummary = useMemo(() => {
    const text = description.trim();
    if (!text) return summaryUnset;
    if (text.length <= 120) return text;
    return `${text.slice(0, 120)}…`;
  }, [description, summaryUnset]);
  const imageCount = galleryImages.length;
  /** ذخیرهٔ واقعی فرم (نه آپلود/ذخیرهٔ گالری) — تنها این حالت در دکمهٔ ذخیره لودینگ دارد */
  const isSubmitting =
    (isEdit ? update.isPending : create.isPending) && !galleryPersisting;
  /** در این مدت دکمهٔ ذخیره غیرفعال است ولی لودینگش روشن نمی‌شود؛
   *  لودینگ روی خود تصویر نمایش داده می‌شود. */
  const isSaving = imageUploading || galleryPersisting || isSubmitting;

  useEffect(() => {
    onSaveStateChange?.({
      disabled: isSaving || !readiness?.ready,
      pending: isSubmitting,
    });
  }, [isSaving, isSubmitting, readiness?.ready, onSaveStateChange]);

  if (isEdit && productLoading && !product) {
    return <AdminLoadingState className="flex-1" />;
  }

  // نقشه انتخاب محدوده ارسال: با تایید محدوده بسته می شود و به فرم برمی گردیم.
  const shippingMapOverlay =
    mapPickerOpen && !catalogFormLocked ? (
      <AdminProductShippingMapOverlay
        initialZone={shippingMapZone}
        onClose={() => setMapPickerOpen(false)}
        onConfirm={(zone) => {
          if (!zone) return;
          setShippingMapZone(zone);
          setShippingScope("map");
          setMapPickerOpen(false);
          // دو خطی: خط اول تأیید ثبت محدوده، خط دوم خلاصهٔ خود محدوده
          appToast.success(
            <>
              {t("admin.catalog.mapZoneSet")}
              <br />
              {formatShippingMapZoneSummary(zone, t, locale)}
            </>
          );
        }}
      />
    ) : null;

  return (
    <>
    <form
      id={PRODUCT_FORM_ID}
      onSubmit={handleSubmit}
      className={ADMIN_PRODUCT_FORM_STACK_CLASS}
    >
      <div className={`${FORM_PANEL_CLASS} relative`}>
        {catalogFormLocked ? (
          <div
            className="dropdown-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4"
            role="region"
            aria-label={t("admin.catalog.setupBeforeProduct")}
          >
            <AdminCatalogPrerequisites embedded />
          </div>
        ) : (
        <div
          className={`flex min-h-0 flex-1 flex-col overflow-hidden transition-opacity duration-200 ${
            mapPickerOpen ? "pointer-events-none opacity-30" : "opacity-100"
          }`}
          aria-hidden={mapPickerOpen}
        >
        <nav
          className="flex w-full shrink-0 items-stretch gap-1.5 px-4 pb-1 pt-3"
          aria-label={t("admin.catalog.productFormSteps")}
        >
          {PRODUCT_TABS.map((tab, idx) => (
            <Fragment key={tab.id}>
            {idx > 0 && (
              <span
                className="h-4 w-px shrink-0 self-center bg-gray-200 dark:bg-white/10"
                aria-hidden
              />
            )}
            <button
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "step" : undefined}
              className={`min-w-0 flex-[1_1_auto] cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap rounded-xl px-2 py-1.5 text-center text-xs font-dana-medium transition-all lg:text-sm ${
                activeTab === tab.id
                  ? PRODUCT_TAB_ACTIVE_CLASS
                  : PRODUCT_TAB_IDLE_CLASS
              }`}
              ref={activeTab === tab.id ? activeTabRef : undefined}
            >
              {"mobileLabelKey" in tab ? (
                <>
                  <span className="lg:hidden">{t(tab.mobileLabelKey)}</span>
                  <span className="hidden lg:inline">
                    {tab.id}. {t(tab.labelKey)}
                  </span>
                </>
              ) : (
                <>
                  <span className="lg:hidden">{t(tab.labelKey)}</span>
                  <span className="hidden lg:inline">
                    {tab.id}. {t(tab.labelKey)}
                  </span>
                </>
              )}
            </button>
            </Fragment>
          ))}
        </nav>

        <div className={TAB_CONTENT_CLASS}>
          {activeTab === 1 && (
            <div className={SPECS_TAB_CLASS}>
              {/* ردیف اول: نام محصول (حداکثر فضا) + بارکد (فقط به اندازهٔ نیاز) */}
              <div className="flex shrink-0 items-end gap-2">
                <div className="relative min-w-0 flex-1 [&_input]:min-h-[38px]">
                  <Input
                    label={t("admin.catalog.productName")}
                    placeholder={t("admin.catalog.productNamePlaceholder")}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameError) setNameError(null);
                    }}
                    error={nameError ?? undefined}
                    inlineError
                    required
                  />
                </div>
                {product && (
                  <div className="relative w-44 shrink-0 max-lg:hidden [&_input]:min-h-[38px] [&_input]:border-gray-100 [&_input]:bg-gray-50/60 [&_input]:text-zinc-500 dark:[&_input]:border-white/10 dark:[&_input]:bg-zinc-700/40 dark:[&_input]:text-gray-300">
                    {/* فیلد LTR داخل فرم RTL است: end-3/pe-10 پیش‌فرض ناهم‌سو
                        می‌شوند (آیکون چپ، پدینگ راست) و متن بارکد زیر آیکون
                        می‌رود — جای فیزیکی راست برای هر دو */}
                    <Input
                      label={t("admin.barcode")}
                      value={product.barcode ?? ""}
                      readOnly
                      dir="ltr"
                      placeholder={t("admin.barcodeAutoGenerate")}
                      className="cursor-not-allowed"
                      trailingSlotPosition="right"
                      trailingSlot={
                        product.barcode ? (
                          <span className="flex items-center justify-center text-gray-400">
                            <Icon name="barcode-scanner" className="h-5 w-5 shrink-0" />
                          </span>
                        ) : undefined
                      }
                    />
                  </div>
                )}
              </div>
              <TextareaScrollbarRail contentKey={description} className="min-h-0 flex-1">
                {(textareaRef) => (
                  <Textarea
                    inputRef={textareaRef}
                    label={t("admin.catalog.productDescription")}
                    placeholder={t("admin.catalog.productDescriptionHint")}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    fillHeight
                    // مثل فرم مقاله: Enter خط جدید می‌زند نه پرش به فیلد بعدی
                    enterAdvancesFocus={false}
                    className={PRODUCT_DESCRIPTION_TEXTAREA_CLASS}
                  />
                )}
              </TextareaScrollbarRail>
              <TabNavButtons current={1} onGo={setActiveTab} locale={locale} />
            </div>
          )}

          {activeTab === 2 && (
            <div className={SPECS_TAB_CLASS}>
              <div className="flex shrink-0 flex-col gap-2">
                {/* ردیف دسته‌بندی: انتخاب دسته و ویرایش ویژگی‌ها هم‌عرض فرم */}
                <div className="flex items-end gap-2">
                  <div className="relative min-w-0 flex-1 [&_input]:min-h-[38px]">
                  <SearchableSelect
                      label={
                        <>
                          {t("admin.category")}
                          {categoryId &&
                        !configLoading &&
                        fixedAttrs.length === 0 &&
                        variantAttrs.length === 0 ? (
                            <span className="font-dana text-[10px] font-normal text-amber-700 dark:text-amber-400">
                              {" "}
                              ({t("admin.catalog.noCategoryAttributes")})
                            </span>
                          ) : null}
                        </>
                      }
                      options={categoryOptions}
                      value={
                        categoryOptions.find((o) => o.id === categoryId)?.name ??
                        ""
                      }
                      selectedId={categoryId}
                      onChange={(_name, id) =>
                        setCategoryId(id != null ? Number(id) : null)
                      }
                      loading={configLoading && !!categoryId}
                      required
                    />
                  </div>

                  {categoryId &&
                    !configLoading && (
                      <Link
                          href={{
                            pathname: "/admin/categories",
                            query: {
                              edit: categoryId,
                              returnTo: `${pathname}?tab=${activeTab}`,
                            },
                          }}
                          title={t("admin.catalog.editCategoryAttributes")}
                          aria-label={t(
                            "admin.catalog.editCategoryAttributes"
                          )}
                          className="flex h-[38px] w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
                        >
                          <Icon name="pencil-square" className="h-5 w-5 shrink-0" />
                        </Link>
                      )}
                </div>

                {/* نوع عرضه و مقادیر قابل سفارش: چیدمان وابسته به نوع فروش —
                    موبایل: باتم‌های نوع عرضه اول و فیلد مقادیر زیرشان؛
                    دسکتاپ: دو ستون (نوع عرضه راست، مقادیر چپ) — بدون کلاس order */}
                {saleType === "wholesale" ? (
                  <div className="grid min-w-0 grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <span className={FORM_FIELD_LABEL_CLASS}>نوع عرضه</span>
                      <div className="grid grid-cols-2 gap-1.5">
                        {([
                          ["retail", "خرده‌فروشی"],
                          ["wholesale", "عمده‌فروشی"],
                        ] as const).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSaleType(val)}
                            className={`flex h-[60px] min-w-0 flex-col items-center justify-center rounded-xl border-2 px-2 text-center transition-all ${
                              saleType === val
                                ? "border-orange-400 bg-orange-300/10"
                                : "border-gray-100 bg-white hover:border-orange-200 dark:border-white/10 dark:bg-zinc-800"
                            }`}
                          >
                            <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white">{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <span className="block text-[11px] font-dana text-gray-500 dark:text-gray-400">مقادیر قابل سفارش</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          dir="ltr"
                          inputMode="numeric"
                          value={stepInput}
                          onChange={(e) => setStepInput(e.target.value.replace(/[^0-9۰-۹]/g, ""))}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddStep();
                            }
                          }}
                          placeholder="یک عدد وارد کنید"
                          className="num h-9 min-w-0 flex-1 rounded-xl border border-gray-100 bg-gray-50 px-2.5 text-sm outline-none focus:border-orange-300 dark:border-white/10 dark:bg-zinc-800 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={handleAddStep}
                          aria-label="افزودن مقدار قابل سفارش"
                          className={`${ADMIN_SECONDARY_ACTION_CLASS} h-9 py-1`}
                        >
                          <Icon name="plus" className="h-4 w-4 shrink-0" />
                          <span>افزودن</span>
                        </button>
                      </div>
                      {steps.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {steps.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => handleRemoveStep(s)}
                              className="num group inline-flex items-center gap-1 rounded-lg bg-orange-300/20 px-2 py-0.5 text-xs font-dana-medium text-orange-600 transition-colors hover:bg-red-100 hover:text-red-600 dark:text-orange-300 dark:hover:bg-red-500/15 dark:hover:text-red-300"
                              aria-label={`حذف ${formatIntegerDigits(s, locale)}`}
                            >
                              {formatIntegerDigits(s, locale)}
                              <Icon name="trash" className="h-3 w-3 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-red-500">
                          حداقل یک مقدار وارد کنید — مشتری در فروشگاه فقط همین‌ها را می‌تواند انتخاب کند.
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="min-w-0 space-y-1.5">
                    <span className={FORM_FIELD_LABEL_CLASS}>نوع عرضه</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {([
                        ["retail", "خرده‌فروشی"],
                        ["wholesale", "عمده‌فروشی"],
                      ] as const).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setSaleType(val)}
                          className={`flex h-[60px] min-w-0 flex-col items-center justify-center rounded-xl border-2 px-2 text-center transition-all ${
                            saleType === val
                              ? "border-orange-400 bg-orange-300/10"
                              : "border-gray-100 bg-white hover:border-orange-200 dark:border-white/10 dark:bg-zinc-800"
                          }`}
                        >
                          <span className="text-sm font-dana-demibold text-zinc-700 dark:text-white">{label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}



                {categoryId && !configLoading && fixedAttrs.length > 0 && (
                  <div className="space-y-2">
                    <div
                      className={
                        // توزیع عرض فرم بین ویژگی‌های ثابت:
                        // موبایل: هر ویژگی یک ردیف کامل
                        // دسکتاپ: تا ۴ ستون مساوی، بیشتر → همان ۴ ستون می‌شکند
                        (
                          {
                            1: "grid grid-cols-1 gap-2 lg:grid-cols-1 lg:gap-2",
                            2: "grid grid-cols-1 gap-2 lg:grid-cols-2 lg:gap-2",
                            3: "grid grid-cols-1 gap-2 lg:grid-cols-3 lg:gap-2",
                          } as Record<number, string>
                        )[fixedAttrs.length] ??
                        "grid grid-cols-1 gap-2 lg:grid-cols-4 lg:gap-2"
                      }
                    >
                      {fixedAttrs.map((attr) => (
                        <div key={attr.id} className="min-w-0">
                            <SearchableMultiSelect
                              label={attr.name}
                              placeholder={t("admin.catalog.fixedAttributesPlaceholder")}
                              searchPlaceholder={t("admin.catalog.fixedAttributesPlaceholder")}
                              menuVariant="combobox"
                              chipsReservedClassName="max-lg:max-h-[6rem] max-lg:overflow-y-auto no-scrollbar"
                              options={valueOptions(attr.id, valueMap)}
                              selectedIds={fixedValues[attr.id] ?? []}
                              onChange={(ids) =>
                                setFixedValues((prev) => ({
                                  ...prev,
                                  [attr.id]: ids,
                                }))
                              }
                            />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>


              <TabNavButtons current={2} onGo={setActiveTab} locale={locale} />
            </div>
          )}

          {activeTab === 3 && (
            <ProductImagesSection
              locale={locale}
              imageCount={imageCount}
              imageInputRef={imageInputRef}
              galleryImages={galleryImages}
              imageUploading={imageUploading}
              handleImages={handleImages}
              mainImageIndex={mainImageIndex}
              setPreviewImageSrc={setPreviewImageSrc}
              setGalleryImages={setGalleryImages}
              setMainImageIndex={setMainImageIndex}
              removeGalleryImage={removeGalleryImage}
              onGo={setActiveTab}
            />
          )}

          {activeTab === 4 && (
            <div className={SHIPPING_TAB_CLASS}>
              <div className="shrink-0">
                  {/* نیمه راست: فروش اعتباری — عرض کامل در خرده‌فروشی، نصف در عمده‌فروشی */}
                  <div className={`self-start ${saleType === "wholesale" ? "" : "lg:col-span-2"}`}>
                    <div className="shrink-0">
                      <label
                        onClick={() => setCreditSale((v) => !v)}
                        className={`flex h-[60px] w-full cursor-pointer items-center justify-between rounded-xl border p-2 transition-colors ${
                          creditSale
                            ? "border-orange-300 bg-orange-300/10 dark:border-orange-500/30 dark:bg-orange-500/10"
                            : "border-gray-100 bg-gray-50/60 dark:border-white/10 dark:bg-zinc-800/40"
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-dana-demibold text-zinc-700 dark:text-white">فروش اعتباری</span>
                          <span className="block mt-0.5 text-[10px] font-dana text-gray-400">
                            قیمت فروش اعتباری هر تنوع در بخش «تنوع‌های قابل ثبت» وارد می‌شود
                          </span>
                        </span>
                        <span
                          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${creditSale ? "bg-orange-400" : "bg-gray-300 dark:bg-zinc-600"}`}
                        >
                          <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${creditSale ? "left-0.5" : "right-0.5"}`} />
                        </span>
                      </label>
                    </div>
                  </div>
              </div>
              {categoryId && !configLoading && (
                <div
                  className={`${LABEL_TO_FIELD_CLASS} flex min-h-0 flex-1 flex-col overflow-hidden`}
                >
                  <div className="flex shrink-0 items-center justify-between gap-2">
                    <span className={FORM_FIELD_LABEL_CLASS}>
                      {variantsSectionLabel}
                    </span>
                    {/* موبایل: دو فلش کنار لیبل تا اسکرول افقی ردیف تنوع‌ها آشکار باشد */}
                    <div className="hidden max-lg:flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollVariantRows(-1)}
                        aria-label="اسکرول ردیف تنوع‌ها به عقب"
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-colors hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-400 dark:hover:text-orange-200"
                      >
                        <Icon
                          name={dir === "rtl" ? "chevron-right-mini" : "chevron-left-mini"}
                          className="h-4 w-4"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollVariantRows(1)}
                        aria-label="اسکرول ردیف تنوع‌ها به جلو"
                        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-colors hover:border-orange-300/50 hover:text-orange-300 dark:border-white/15 dark:text-gray-400 dark:hover:text-orange-200"
                      >
                        <Icon
                          name={dir === "rtl" ? "chevron-left-mini" : "chevron-right-mini"}
                          className="h-4 w-4"
                        />
                      </button>
                    </div>
                  </div>
                  <div
                    className={`${SCROLL_NO_BAR_CLASS} flex flex-col gap-2`}
                  >
                    {/* موبایل: ردیف‌های تنوع در یک اسکرولر افقی مشترک — همهٔ فیلدهای
                        یک تنوع در یک خط افقی می‌مانند و ستون‌ها بین ردیف‌ها هم‌ترازند */}
                    <div
                      ref={variantHScrollRef}
                      className="no-scrollbar min-w-0 overflow-x-auto"
                    >
                      <div className="flex flex-col gap-2 max-lg:w-max">
            {variants.map((row, vi) => (
              <div
                key={vi}
                className={VARIANT_ROW_CLASS}
                style={
                  {
                    // عرض ستون‌های دسکتاپ — فیلدهای قیمت/قیمت اعتباری باریک‌تر
                    // (لیبل‌شان با whitespace-nowrap روی wrapper، دوخطی نمی‌شود)
                    // و ستون‌های عددی لیبل‌دار کف min-content دارند.
                    ["--variant-grid-template" as string]: [
                      `repeat(${variantAttrs.length}, minmax(0, 1fr))`,
                      "minmax(0, 1fr)", // SKU
                      "minmax(min-content, 0.98fr)", // قیمت خرید
                      "minmax(min-content, 0.98fr)", // قیمت
                      ...(saleType === "wholesale"
                        ? ["minmax(min-content, 0.98fr)"]
                        : []), // قیمت عمده
                      ...(creditSale
                        ? ["minmax(min-content, 0.98fr)"]
                        : []), // قیمت اعتباری
                      "minmax(min-content, 0.67fr)", // موجودی
                      "minmax(min-content, 0.67fr)", // نقطه سفارش — هم‌عرض موجودی
                      "auto", // سطل حذف
                    ].join(" "),
                  } as React.CSSProperties
                }
              >
                {variantAttrs.map((attr) => (
                  <div key={`${vi}-${attr.id}`} className={VARIANT_ATTR_FIELD_CLASS}>
                    <SearchableSelect
                      // لیبل فقط در ردیف اول نشان داده می‌شود تا ردیف‌های
                      // بعدی فشرده‌تر باشند و جا برای چند تنوع باز بماند
                      label={vi === 0 ? attr.name : ""}
                      hideLabel={vi !== 0}
                      // بدون «…» انتهای متن (پلیس‌هولدر پیش‌فرض «انتخاب کنید…» است)
                      placeholder="انتخاب کنید"
                      options={valueOptions(attr.id, valueMap)}
                      value={
                        valueOptions(attr.id, valueMap).find(
                          (o) => o.id === row.attribute_values[attr.id]
                        )?.name ?? ""
                      }
                      selectedId={row.attribute_values[attr.id] ?? null}
                      onChange={(_n, id) =>
                        setVariantAttr(
                          vi,
                          attr.id,
                          id != null ? Number(id) : null
                        )
                      }
                      required={vi === pendingVariantIndex}
                      error={
                        vi === pendingVariantIndex && showPendingVariantErrors
                          ? pendingVariantFieldErrors.attrErrors[attr.id]
                          : undefined
                      }
                      inlineError={
                        vi === pendingVariantIndex && showPendingVariantErrors
                      }
                      onErrorDismiss={() => setShowPendingVariantErrors(false)}
                    />
                  </div>
                ))}
                <div className={`${VARIANT_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}>
                  <Input
                    label={
                      vi === 0 ? (
                        <>
                          <span className="lg:hidden">
                            {t("admin.catalog.warehouseSkuMobile")}
                          </span>
                          <span className="hidden lg:inline">
                            {/* فقط در فروش اعتباری، «(SKU)» از لیبل حذف می‌شود
                                تا ستون باریک‌تر شود و لیبل دوخطی نشود */}
                            {creditSale
                              ? t("admin.catalog.warehouseSkuMobile")
                              : t("admin.catalog.warehouseSku")}
                          </span>
                        </>
                      ) : (
                        ""
                      )
                    }
                    hideLabel={vi !== 0}
                    placeholder={t("admin.catalog.warehouseSkuPlaceholder")}
                    dir="ltr"
                    value={row.sku}
                    onChange={(e) =>
                      updateVariant(vi, { sku: e.target.value })
                    }
                    required={vi === pendingVariantIndex}
                    error={
                      vi === pendingVariantIndex && showPendingVariantErrors
                        ? pendingVariantFieldErrors.sku
                        : undefined
                    }
                    inlineError={
                      vi === pendingVariantIndex && showPendingVariantErrors
                    }
                    onErrorDismiss={() => setShowPendingVariantErrors(false)}
                  />
                </div>
                <div
                  className={`${VARIANT_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}
                >
                  <MoneyInput
                    label={vi === 0 ? t("admin.catalog.variantCostPrice") : ""}
                    hideLabel={vi !== 0}
                    placeholder=""
                    showUnitAdornment={false}
                    compact
                    className={VARIANT_NUMERIC_CENTER_CLASS}
                    value={row.cost_price ?? 0}
                    onChange={(price) =>
                      updateVariant(vi, {
                        cost_price: price > 0 ? price : null,
                      })
                    }
                  />
                </div>
                <div
                  className={`${VARIANT_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}
                >
                  <MoneyInput
                    label={vi === 0 ? t("admin.catalog.variantPrice", unitVars) : ""}
                    hideLabel={vi !== 0}
                    placeholder=""
                    showUnitAdornment={false}
                    compact
                    className={VARIANT_NUMERIC_CENTER_CLASS}
                    value={row.price}
                    onChange={(price) => updateVariant(vi, { price })}
                    error={
                      vi === pendingVariantIndex && showPendingVariantErrors
                        ? pendingVariantFieldErrors.price
                        : undefined
                    }
                    inlineError={
                      vi === pendingVariantIndex && showPendingVariantErrors
                    }
                    onErrorDismiss={() => setShowPendingVariantErrors(false)}
                  />
                </div>
                {saleType === "wholesale" && (
                  <div
                    className={`${VARIANT_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}
                  >
                    <MoneyInput
                      label={vi === 0 ? t("admin.catalog.variantWholesalePrice") : ""}
                      hideLabel={vi !== 0}
                      placeholder=""
                      showUnitAdornment={false}
                      compact
                      className={VARIANT_NUMERIC_CENTER_CLASS}
                      value={row.wholesale_price ?? 0}
                      onChange={(price) =>
                        updateVariant(vi, {
                          wholesale_price: price > 0 ? price : null,
                        })
                      }
                      error={
                        vi === pendingVariantIndex && showPendingVariantErrors
                          ? pendingVariantFieldErrors.wholesale_price
                          : undefined
                      }
                      inlineError={
                        vi === pendingVariantIndex && showPendingVariantErrors
                      }
                      onErrorDismiss={() => setShowPendingVariantErrors(false)}
                    />
                  </div>
                )}
                {creditSale && (
                  <div
                    className={`${VARIANT_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}
                  >
                    <MoneyInput
                      label={vi === 0 ? t("admin.catalog.variantCreditPrice") : ""}
                      hideLabel={vi !== 0}
                      placeholder=""
                      showUnitAdornment={false}
                      compact
                      className={VARIANT_NUMERIC_CENTER_CLASS}
                      value={row.credit_price ?? 0}
                      onChange={(price) =>
                        updateVariant(vi, {
                          credit_price: price > 0 ? price : null,
                        })
                      }
                      error={
                        vi === pendingVariantIndex && showPendingVariantErrors
                          ? pendingVariantFieldErrors.credit_price
                          : undefined
                      }
                      inlineError={
                        vi === pendingVariantIndex && showPendingVariantErrors
                      }
                      onErrorDismiss={() => setShowPendingVariantErrors(false)}
                    />
                  </div>
                )}
                <div
                  className={`${VARIANT_NARROW_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}
                >
                  <Input
                    label={vi === 0 ? t("admin.stock") : ""}
                    hideLabel={vi !== 0}
                    dir="ltr"
                    type="text"
                    inputMode="numeric"
                    quantitySpinners
                    className={VARIANT_NUMERIC_CENTER_CLASS}
                    value={
                      row.stock === 0
                        ? ""
                        : ensureDigitsForLocale(String(row.stock), locale)
                    }
                    onChange={(e) =>
                      updateVariant(vi, {
                        // ارقام فارسی/عربی به لاتین نرمال می‌شود؛ state همیشه لاتین
                        stock:
                          Number(
                            normalizeAmountDigits(e.target.value).replace(
                              /\D/g,
                              ""
                            )
                          ) || 0,
                      })
                    }
                    error={
                      vi === pendingVariantIndex && showPendingVariantErrors
                        ? pendingVariantFieldErrors.stock
                        : undefined
                    }
                    inlineError={
                      vi === pendingVariantIndex && showPendingVariantErrors
                    }
                    onErrorDismiss={() => setShowPendingVariantErrors(false)}
                  />
                </div>
                <div
                  className={`${VARIANT_NARROW_FIELD_CLASS} ${VARIANT_LABEL_NOWRAP_CLASS}`}
                >
                  <Input
                    label={vi === 0 ? t("admin.catalog.reorderPoint") : ""}
                    hideLabel={vi !== 0}
                    dir="ltr"
                    type="text"
                    inputMode="numeric"
                    min={0}
                    quantitySpinners
                    className={VARIANT_NUMERIC_CENTER_CLASS}
                    value={
                      (row.reorder_point ?? 0) === 0
                        ? ""
                        : ensureDigitsForLocale(
                            String(row.reorder_point ?? 0),
                            locale
                          )
                    }
                    onKeyDown={(e) => handleReorderPointEnterKey(vi, e)}
                    onChange={(e) =>
                      updateVariant(vi, {
                        // ارقام فارسی/عربی به لاتین نرمال می‌شود؛ state همیشه لاتین
                        reorder_point: Math.max(
                          0,
                          Number(
                            normalizeAmountDigits(e.target.value).replace(
                              /\D/g,
                              ""
                            )
                          ) || 0
                        ),
                      })
                    }
                  />
                </div>
                <div className={VARIANT_TRASH_CELL_CLASS}>
                  <button
                    type="button"
                    onClick={() => handleVariantTrash(vi)}
                    className="flex h-[34px] w-7 shrink-0 cursor-pointer items-center justify-center p-0.5 text-gray-400 transition-colors hover:text-red-500 lg:h-[34px] lg:w-10 lg:p-1"
                    aria-label={
                      variants.length <= 1
                        ? t("admin.catalog.clearVariantFields")
                        : t("admin.catalog.removeVariant")
                    }
                  >
                    <Icon
                      name="trash"
                      className="h-4 w-4 shrink-0 lg:h-7 lg:w-7"
                    />
                  </button>
                </div>
              </div>
            ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 justify-center pb-1">
                      <button
                        type="button"
                        ref={addVariantButtonRef}
                        onClick={handleAddVariantRow}
                        aria-label={t("admin.catalog.addVariant")}
                        disabled={!pendingVariantComplete}
                        className={`flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-zinc-500 transition-all dark:border-white/15 dark:text-gray-400 ${
                          pendingVariantComplete
                            ? "cursor-pointer hover:border-orange-300/50 hover:text-orange-300 dark:hover:border-orange-300/40 dark:hover:text-orange-200"
                            : "cursor-not-allowed opacity-40"
                        }`}
                      >
                        <Icon name="plus" className="h-4 w-4 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <TabNavButtons current={4} onGo={setActiveTab} locale={locale} />
            </div>
          )}

          {activeTab === 5 && (
            <div className={SHIPPING_TAB_CLASS}>
              {/* ردیف اول: کلاس ارسال 3fr · نحوه ارسال 6fr · نوع بسته بندی 3fr */}
              <div className="grid shrink-0 grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-3">
                  {/* کلاس ارسال — لیست پایین‌افتادنی مثل نحوهٔ ارسال */}
                  <SearchableSelect
                    label={t("admin.catalog.shippingClass")}
                    placeholder={t("admin.catalog.shippingClassNone")}
                    menuVariant="combobox"
                    options={shippingClassOptions}
                    // فیلد متنِ گزینهٔ انتخاب‌شده را نشان می‌دهد — نه کلید آن
                    value={
                      shippingClassOptions.find((o) => o.id === shippingClass)?.name ?? ""
                    }
                    selectedId={shippingClass || null}
                    onChange={(_name, id) =>
                      setShippingClass((id as typeof shippingClass) ?? "")
                    }
                    clearOnEmpty
                  />
                  {!isMobileView && (
                    <p className="mt-1 whitespace-nowrap text-xs font-dana text-gray-400 dark:text-gray-500">
                      {t("admin.catalog.shippingClassHint")}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-6">
                  <SearchableMultiSelect
                    label={t("admin.catalog.shippingMethod")}
                    placeholder={t("admin.catalog.shippingRulesPlaceholder")}
                    searchPlaceholder={t("admin.catalog.shippingRulesPlaceholder")}
                    menuVariant="combobox"
                    options={shippingRuleOptions}
                    selectedIds={activeShippingRuleIds}
                    onChange={(ids) => setShippingRuleIds(ids)}
                    hint={
                      !isMobileView && activeShippingRuleIds.length === 0
                        ? t("admin.catalog.shippingRulesHint")
                        : undefined
                    }
                    trailingAccessory={
                      <Link
                        href={{
                          pathname: "/admin/shipping-routes",
                          query: {
                            tab: "methods",
                            returnTo: `${pathname}?tab=${activeTab}`,
                          },
                        }}
                        title={t("admin.catalog.addShippingRule")}
                        aria-label={t("admin.catalog.addShippingRule")}
                        className="flex h-[42px] w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
                      >
                        <Icon name="plus" className="h-5 w-5 shrink-0" />
                      </Link>
                    }
                  />
                </div>

                <div className="lg:col-span-3">
                  <SearchableMultiSelect
                    label={t("admin.catalog.packagingType")}
                    placeholder={t("admin.catalog.packagingPlaceholder")}
                    searchPlaceholder={t("admin.catalog.packagingPlaceholder")}
                    menuVariant="combobox"
                    options={packagingOptions}
                    selectedIds={packagingIds}
                    onChange={(ids) => setPackagingIds(ids)}
                    hint={
                      !isMobileView && packagingIds.length === 0
                        ? t("admin.catalog.packagingHint")
                        : undefined
                    }
                    trailingAccessory={
                      <button
                        type="button"
                        onClick={() => {
                          setNewPackagingName("");
                          setEditingPackagingId(null);
                          setDeletingPackagingId(null);
                          setPackagingModalOpen(true);
                        }}
                        title={t("admin.catalog.addPackaging")}
                        aria-label={t("admin.catalog.addPackaging")}
                        className="flex h-[42px] w-10 shrink-0 items-center justify-center rounded-xl border border-gray-100 text-gray-400 transition-colors hover:bg-orange-100 hover:text-orange-500 dark:border-white/10 dark:hover:bg-orange-500/15 dark:hover:text-orange-300"
                      >
                        <Icon name="plus" className="h-5 w-5 shrink-0" />
                      </button>
                    }
                  />
                </div>
              </div>
              {/* وزن و ابعاد بسته هر تنوع — مبنای هزینه ارسال؛ وزن حجمی خودکار محاسبه می‌شود */}
              <div className="shrink-0 rounded-2xl border border-gray-100 p-2 dark:border-white/10">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                  <span className="text-sm font-dana-medium text-zinc-700 dark:text-white">
                    {t("admin.catalog.packageDims")}
                  </span>
                </div>
                <div className="dropdown-scroll max-h-44 space-y-1.5 overflow-y-auto pe-1">
                  {variants.map((row, vi) => {
                    const volumetric =
                      ((row.length_cm ?? 0) * (row.width_cm ?? 0) * (row.height_cm ?? 0)) / 6000;
                    const unit =
                      row.weight_unit ?? inferWeightUnit(row.weight ?? 0);
                    const lengthUnit = row.length_unit ?? "cm";
                    // نام کامل محصول = نام محصول + مقادیر ویژگی‌های انتخاب‌شدهٔ همین تنوع
                    const fullName = [
                      name.trim(),
                      ...variantAttrs.map((attr) => {
                        const valId = row.attribute_values[attr.id];
                        return (
                          valueOptions(attr.id, valueMap).find((o) => o.id === valId)
                            ?.name ?? ""
                        );
                      }),
                    ]
                      .filter(Boolean)
                      .join(" ");
                    return (
                      <div
                        key={vi}
                        className="grid grid-cols-2 items-end gap-1.5 lg:grid-cols-[2.7fr_repeat(5,minmax(0,1fr))]"
                      >
                        <div className="col-span-2 min-w-0 lg:col-span-1">
                          <Input
                            label={vi === 0 ? t("admin.catalog.productName") : ""}
                            hideLabel={vi !== 0}
                            value={fullName}
                            readOnly
                            title={fullName}
                            className="text-gray-500 dark:text-gray-400"
                          />
                        </div>
                        <Input
                          label={vi === 0 ? t("admin.catalog.variantWeight") : ""}
                          hideLabel={vi !== 0}
                          dir="ltr"
                          type="text"
                          inputMode="decimal"
                          className={VARIANT_NUMERIC_CENTER_CLASS}
                          style={unitChipFieldStyle(dir)}
                          value={
                            (row.weight ?? 0) === 0
                              ? ""
                              : ensureDigitsForLocale(
                                  gramsToDisplay(row.weight ?? 0, unit),
                                  locale
                                )
                          }
                          onChange={(e) =>
                            updateVariant(vi, {
                              weight: displayToGrams(e.target.value, unit),
                            })
                          }
                          trailingSlotPosition={dir === "rtl" ? "end" : "right"}
                          trailingSlotInset="tight"
                          trailingSlot={
                            <SelectMenu
                              value={unit}
                              options={WEIGHT_UNIT_OPTIONS.map((u) => ({
                                value: u,
                                label: t(WEIGHT_UNIT_LABEL_KEY[u]),
                              }))}
                              onChange={(u) =>
                                updateVariant(vi, {
                                  weight_unit: u as AdminWeightUnit,
                                })
                              }
                              listMinWidth={88}
                              triggerLabel={WEIGHT_UNIT_SYMBOL[unit]}
                              ariaLabel={t("admin.catalog.weightUnit")}
                              className="h-6 rounded-md px-0.5 text-[11px] font-dana text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/10"
                            />
                          }
                        />
                        {(
                          [
                            ["length_cm", "admin.catalog.packageLength"],
                            ["width_cm", "admin.catalog.packageWidth"],
                            ["height_cm", "admin.catalog.packageHeight"],
                          ] as const
                        ).map(([key, labelKey]) => (
                          <Input
                            key={key}
                            label={vi === 0 ? t(labelKey) : ""}
                            hideLabel={vi !== 0}
                            dir="ltr"
                            type="text"
                            inputMode="decimal"
                            className={VARIANT_NUMERIC_CENTER_CLASS}
                            style={unitChipFieldStyle(dir)}
                            value={
                              row[key] == null || row[key] === 0
                                ? ""
                                : ensureDigitsForLocale(
                                    cmToDisplay(Number(row[key]), lengthUnit),
                                    locale
                                  )
                            }
                            onChange={(e) =>
                              updateVariant(vi, {
                                [key]: displayToCm(e.target.value, lengthUnit),
                              })
                            }
                            trailingSlotPosition={dir === "rtl" ? "end" : "right"}
                            trailingSlotInset="tight"
                            trailingSlot={
                              <SelectMenu
                                value={lengthUnit}
                                options={LENGTH_UNIT_OPTIONS.map((u) => ({
                                  value: u,
                                  label: t(LENGTH_UNIT_LABEL_KEY[u]),
                                }))}
                                onChange={(u) =>
                                  updateVariant(vi, {
                                    length_unit: u as AdminLengthUnit,
                                  })
                                }
                                listMinWidth={72}
                                triggerLabel={LENGTH_UNIT_SYMBOL[lengthUnit]}
                                ariaLabel={t("admin.catalog.lengthUnit")}
                                className="h-6 rounded-md px-0.5 text-[11px] font-dana text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/10"
                              />
                            }
                          />
                        ))}
                        <Input
                          label={vi === 0 ? t("admin.catalog.volumetricWeight") : ""}
                          hideLabel={vi !== 0}
                          dir="ltr"
                          value={ensureDigitsForLocale(
                            volumetric > 0 ? volumetric.toFixed(1) : "0",
                            locale
                          )}
                          readOnly
                          className={`${VARIANT_NUMERIC_CENTER_CLASS} text-gray-500 dark:text-gray-400`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
              <div
                className={`${LABEL_TO_FIELD_CLASS} flex min-h-0 flex-1 flex-col justify-end`}
              >
                <span className={`${FORM_FIELD_LABEL_CLASS} shrink-0`}>
                  {t("admin.catalog.shippingScope")}
                </span>
                <div className="grid min-h-0 flex-1 gap-1.5 sm:grid-cols-2 sm:auto-rows-fr">
                  <button
                    type="button"
                    aria-pressed={shippingScope === "iran_all"}
                    onClick={selectIranShipping}
                    className={`${SHIPPING_SCOPE_OPTION_BASE} ${
                      shippingScope === "iran_all"
                        ? SHIPPING_SCOPE_OPTION_ACTIVE
                        : SHIPPING_SCOPE_OPTION_IDLE
                    }`}
                  >
                    <Icon name="iran" className="h-6 w-6 shrink-0" />
                    <span className="text-sm font-dana">
                      {t("admin.catalog.scopeIran")}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={shippingScope === "map"}
                    onClick={openMapPicker}
                    className={`${SHIPPING_SCOPE_OPTION_BASE} ${
                      shippingScope === "map"
                        ? SHIPPING_SCOPE_OPTION_ACTIVE
                        : SHIPPING_SCOPE_OPTION_IDLE
                    }`}
                  >
                    <Icon name="map-pin" className="h-6 w-6 shrink-0" />
                    <span className="text-sm font-dana">
                      {t("admin.catalog.scopeMap")}
                    </span>
                  </button>
                </div>
              </div>
              <TabNavButtons current={5} onGo={setActiveTab} locale={locale} />
            </div>
          )}

          {activeTab === 6 && (
            <div className={SPECS_TAB_CLASS}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 min-h-0">
                {/* ستون ۱: مشخصات */}
                <div className="rounded-2xl border border-gray-100 dark:border-white/5 p-4 flex flex-col gap-3 min-h-0 overflow-y-auto admin-inset-scrollbar">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-orange-300/15 flex items-center justify-center">
                      <Icon name="cube" className="w-4 h-4 text-orange-300" />
                    </div>
                    <h4 className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
                      {t("admin.catalog.accordion.specs")}
                    </h4>
                  </div>
                  <div className="flex flex-col gap-3 flex-1">
                    {/* دسته‌بندی */}
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs font-dana-medium text-gray-500 dark:text-gray-400">
                        {t("admin.categories")}
                      </dt>
                      <dd className="text-sm font-dana text-zinc-700 dark:text-white">
                        {selectedCategoryName || summaryUnset}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs font-dana-medium text-gray-500 dark:text-gray-400">
                        {t("admin.catalog.productName")}
                      </dt>
                      <dd className="text-sm font-dana text-zinc-700 dark:text-white">
                        {name.trim() || summaryUnset}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <dt className="text-xs font-dana-medium text-gray-500 dark:text-gray-400">
                        {t("admin.catalog.productDescription")}
                      </dt>
                      <dd className="text-sm font-dana text-zinc-700 dark:text-white line-clamp-3">
                        {descriptionSummary}
                      </dd>
                    </div>
                    <SubmitSummaryRow
                      label={t("admin.catalog.productImages")}
                      value={formatIntegerDigits(imageCount, locale)}
                    />
                  </div>
                </div>

                {/* ستون ۲: ویژگی‌ها و تنوع‌ها */}
                <div className="rounded-2xl border border-gray-100 dark:border-white/5 p-4 flex flex-col gap-3 min-h-0 overflow-y-auto admin-inset-scrollbar">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-orange-300/15 flex items-center justify-center">
                      <Icon name="rectangle-stack" className="w-4 h-4 text-orange-300" />
                    </div>
                    <h4 className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
                      {t("admin.catalog.attributesAndVariants")}
                    </h4>
                  </div>
                  <div className="flex flex-col gap-3 flex-1">
                    {/* ویژگی‌های ثابت */}
                    {fixedAttrs.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <dt className="text-xs font-dana-medium text-gray-500 dark:text-gray-400">
                          {t("admin.catalog.fixedAttributes")}
                        </dt>
                        <div dir={dir} className="flex flex-col gap-1.5 pe-3">
                          {fixedAttrs.map((attr) => {
                            const valIds = fixedValues[attr.id] ?? [];
                            const labels = valIds
                              .map(
                                (valId) =>
                                  valueOptions(attr.id, valueMap).find((o) => o.id === valId)?.name
                              )
                              .filter(Boolean) as string[];
                            return (
                              <div key={attr.id} className="flex flex-col gap-0.5">
                                <span className="text-[11px] font-dana-medium text-gray-400 dark:text-gray-500">
                                  {attr.name}
                                </span>
                                {labels.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {labels.map((label) => (
                                      <span
                                        key={label}
                                        className="badge-center inline-flex items-center rounded-full bg-orange-300/15 px-2 py-0.5 text-[11px] font-dana text-orange-700 dark:text-orange-300"
                                      >
                                        {label}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-xs font-dana text-gray-400 dark:text-gray-500">
                                    {summaryUnset}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* تنوع‌های محصول */}
                    <SubmitSummaryRow
                      label={t("admin.catalog.variantsProductLabelFallback")}
                      value={t("admin.catalog.summaryVariantsCount", {
                        count: variants.length,
                      })}
                    />
                    {variantsSummaryLines.length > 0 && (
                      <div dir={dir} className="flex flex-col gap-1 pe-3">
                        {variantsSummaryLines.map((line, lineIndex) => (
                          <div
                            key={`variant-summary-${lineIndex}`}
                            className="text-xs font-dana text-zinc-600 dark:text-gray-300"
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* ستون ۳: ارسال */}
                <div className="rounded-2xl border border-gray-100 dark:border-white/5 p-4 flex flex-col gap-3 min-h-0 overflow-y-auto admin-inset-scrollbar">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-orange-300/15 flex items-center justify-center">
                      <Icon name="truck" className="w-4 h-4 text-orange-300" />
                    </div>
                    <h4 className="text-sm font-dana-demibold text-zinc-700 dark:text-white">
                      {t("admin.catalog.accordion.shipping")}
                    </h4>
                  </div>
                  <dl className="flex flex-col gap-2 flex-1">
                    {activeShippingRuleIds.length > 0 ? (
                      <div dir={dir} className="flex flex-col gap-1.5">
                        <dt className="shrink-0 text-xs font-dana-medium text-gray-500 dark:text-gray-400">
                          {t("admin.catalog.shippingMethod")}
                        </dt>
                        {activeShippingRuleIds.map((rid) => (
                          <span
                            key={rid}
                            className="text-sm font-dana text-zinc-700 dark:text-white"
                          >
                            {shippingRuleOptions.find((o) => o.id === rid)
                              ?.name ?? String(rid)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <SubmitSummaryRow
                        label={t("admin.catalog.shippingMethod")}
                        value={summaryUnset}
                      />
                    )}
                    {packagingIds.length > 0 ? (
                      <div dir={dir} className="flex flex-col gap-1.5">
                        <dt className="shrink-0 text-xs font-dana-medium text-gray-500 dark:text-gray-400">
                          {t("admin.catalog.packagingType")}
                        </dt>
                        <div className="flex flex-wrap gap-1">
                          {packagingIds.map((pid) => {
                            const pkgName =
                              packagingOptions.find((o) => o.id === pid)?.name ??
                              String(pid);
                            return (
                              <span
                                key={pid}
                                className="badge-center inline-flex items-center rounded-full bg-orange-300/15 px-2 py-0.5 text-[11px] font-dana text-orange-700 dark:text-orange-300"
                              >
                                {pkgName}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <SubmitSummaryRow
                        label={t("admin.catalog.packagingType")}
                        value={summaryUnset}
                      />
                    )}
                    <SubmitSummaryRow
                      label={t("admin.catalog.shippingScope")}
                      value={
                        shippingScope === "iran_all"
                          ? t("admin.catalog.scopeIran")
                          : isValidShippingMapZone(shippingMapZone)
                            ? formatShippingMapZoneSummary(
                                shippingMapZone,
                                t,
                                locale
                              )
                            : t("admin.catalog.scopeMap")
                      }
                    />
                  </dl>
                </div>
              </div>

              <div className="mt-auto grid shrink-0 grid-cols-2 gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setActiveTab(5)}
                  className={`${SUBMIT_PRODUCT_BUTTON_CLASS} w-full justify-center`}
                >
                  {PRODUCT_TAB_TEXT.previous[locale]}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !readiness?.ready}
                  className={`${SUBMIT_PRODUCT_BUTTON_CLASS} w-full justify-center`}
                >
                  {isSubmitting ? (
                    <AdminLoadingState variant="dots" className="min-h-6" />
                  ) : (
                    <>
                      <SaveIcon />
                      <span>{isEdit ? t("common.save") : t("admin.catalog.createProduct")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>
        </div>
        )}
        {shippingMapOverlay && mapPortalHost
          ? createPortal(shippingMapOverlay, mapPortalHost)
          : shippingMapOverlay}

      </div>
      {/* بزرگنمایی تصویر انتخاب‌شده */}
      <AdminImagePreviewModal
        open={previewImageSrc !== null}
        src={previewImageSrc}
        onClose={() => setPreviewImageSrc(null)}
      />

      {/* افزودن نوع بسته‌بندی جدید */}
      <AdminProductPackagingModal
        open={packagingModalOpen}
        onClose={() => setPackagingModalOpen(false)}
        name={newPackagingName}
        onNameChange={setNewPackagingName}
        onSubmitNew={submitNewPackaging}
        packagingTypes={packagingTypes}
        editingId={editingPackagingId}
        editingName={editingPackagingName}
        onEditingNameChange={setEditingPackagingName}
        onStartEdit={(pkg) => {
          setEditingPackagingId(pkg.id);
          setEditingPackagingName(pkg.name);
          setDeletingPackagingId(null);
        }}
        onCancelEdit={() => setEditingPackagingId(null)}
        onSubmitEdit={submitPackagingEdit}
        updatePending={updatePackagingType.isPending}
        deletingId={deletingPackagingId}
        onStartDelete={(id) => {
          setDeletingPackagingId(id);
          setEditingPackagingId(null);
        }}
        onCancelDelete={() => setDeletingPackagingId(null)}
        onSubmitDelete={submitPackagingDelete}
        deletePending={deletePackagingType.isPending}
      />
    </form>
    </>
  );
}
