"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { toast } from "react-toastify";
import { useMemo, useRef, useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useCreateAdminSupplier,
  useUpdateAdminSupplier,
  type CreateAdminSupplierBody,
  type UpdateAdminSupplierBody,
} from "@/hooks/queries/use-admin-suppliers";
import type { MockSupplierApplication } from "@/data/mock-panel-data";
import { useAdminRoles } from "@/hooks/queries/use-admin-roles";
import {
  adminUserDocumentSlots,
  adminUserDocumentSlotLabel,
} from "@/lib/admin-user-document-slots";
import {
  inlineErrorInputClass,
  inlineErrorTextClass,
} from "@/lib/i18n/inline-error-align";
import { digitsOnly } from "@/lib/digits-only";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_CREATE_USER_ADDRESS_CLASS,
  ADMIN_USER_CREATE_USER_BODY_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import {
  isValidIranMobile,
  isValidIranNationalCode,
  normalizeIranMobile,
} from "@/lib/auth/validation";
import { applyGroupedPhoneDisplay } from "@/lib/phone-input-display";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import { IRAN_BANK_NAMES } from "@/lib/iran-banks";

/** گزینه‌های لیست بانک — شناسه و نام یکسان */
const BANK_OPTIONS = IRAN_BANK_NAMES.map((name) => ({ id: name, name }));

/** شماره کارت ۱۶ رقمی: ۴ رقم ۴ رقم با « - » */
function formatCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 - ");
}

/** نقش‌هایی که در فهرست «زمینه همکاری» نمی‌آیند: مدیر ارشد/مدیر/مشتری خودِ سایت‌اند نه همکار */
const NON_PARTNER_ROLE_SLUGS = new Set([
  "super_admin",
  "admin",
  "manager",
  "user",
  "customer",
]);

/** موبایل، کد ملی، کد پستی — فقط رقم، متن وسط‌چین */
const NUMERIC_CENTER_INPUT_CLASS =
  "field-text-center text-center placeholder:text-center";

const EMPTY_LOCATION: ProvinceCityValue = {
  provinceId: null,
  provinceName: "",
  cityName: "",
  cityId: null,
};

type SupplierCreateFieldKey =
  | "full_name"
  | "national_id"
  | "shop_name"
  | "cooperation"
  | "mobile"
  | "secondary_phone"
  | "email"
  | "province"
  | "city"
  | "address";

type SupplierCreateFieldErrors = Partial<
  Record<SupplierCreateFieldKey, string>
>;

/** خطای API با نگاشت فیلدها (مثل فرم ایجاد کاربر) */
type ApiError = Error & { status?: number; errors?: Record<string, string[]> };

interface AdminSupplierCreatePanelProps {
  onBack: () => void;
  onCreated: () => void;
  /** حالت ویرایش — رکورد موجود فرم را پیش‌پر می‌کند و به‌جای POST، PATCH می‌زند */
  editSupplier?: MockSupplierApplication;
  /** عنوان دلخواه فرم (پیش‌فرض: عنوان ایجاد/ویرایش همکار) */
  title?: string;
  /** متن دلخواه دکمه ثبت */
  submitLabel?: string;
  /** نقش پیش‌فرض «زمینه همکاری» با اسلاگ نقش (مثلا supplier) */
  defaultCooperationSlug?: string;
  /** آپلود مدارک نمایش داده نشود (ثبت سریع طرف حساب از فرم فاکتور خرید) */
  hideDocuments?: boolean;
}

export function AdminSupplierCreatePanel({
  onBack,
  onCreated,
  editSupplier,
  title,
  submitLabel,
  defaultCooperationSlug,
  hideDocuments = false,
}: AdminSupplierCreatePanelProps) {
  const { t, dir: localeDir, locale } = useLocale();
  const create = useCreateAdminSupplier();
  const update = useUpdateAdminSupplier();
  const isEditing = Boolean(editSupplier);
  const { data: roles = [] } = useAdminRoles();

  const [fullName, setFullName] = useState(editSupplier?.full_name ?? "");
  const [nationalId, setNationalId] = useState(editSupplier?.national_id ?? "");
  const [economicCodeValue, setEconomicCodeValue] = useState(
    editSupplier?.economic_code ?? ""
  );
  const [shopName, setShopName] = useState(editSupplier?.shop_name ?? "");
  const [cooperationRoleId, setCooperationRoleId] = useState<number | null>(
    editSupplier?.cooperation_role_id ?? null
  );
  const [mobile, setMobile] = useState(editSupplier?.mobile ?? "");
  /** شماره تماس اضطراری — اختیاری */
  const [secondaryPhone, setSecondaryPhone] = useState(
    editSupplier?.secondary_phone ?? ""
  );
  const [email, setEmail] = useState(editSupplier?.email ?? "");
  const [location, setLocation] = useState<ProvinceCityValue>(() =>
    editSupplier
      ? {
          provinceId: editSupplier.province_id ?? null,
          provinceName: editSupplier.province ?? "",
          cityName: editSupplier.city ?? "",
          cityId: editSupplier.city_id ?? null,
        }
      : EMPTY_LOCATION
  );
  const [postalCode, setPostalCode] = useState(editSupplier?.postal_code ?? "");
  // اطلاعات بانکی: از رکورد همکار پیش‌پر می‌شود (شبا بدون IR در state)
  const [bankName, setBankName] = useState(
    editSupplier?.bank_details?.bank_name ?? ""
  );
  const [bankAccountName, setBankAccountName] = useState(
    editSupplier?.bank_details?.bank_account_name ?? ""
  );
  const [bankCard, setBankCard] = useState(
    (editSupplier?.bank_details?.card_number ?? "").replace(/\D/g, "").slice(0, 16)
  );
  const [bankIban, setBankIban] = useState(
    (editSupplier?.bank_details?.iban ?? "")
      .toUpperCase()
      .replace(/^IR/, "")
      .replace(/\D/g, "")
      .slice(0, 24)
  );
  const [streetAddress, setStreetAddress] = useState(
    editSupplier?.address ?? editSupplier?.street_address ?? ""
  );
  const [fieldErrors, setFieldErrors] = useState<SupplierCreateFieldErrors>(
    {}
  );

  /** مدارک انتخاب‌شده به تفکیک نوع (کلید = type در DocumentType) */
  const [documents, setDocuments] = useState<Record<string, File>>({});
  const [docErrors, setDocErrors] = useState<Record<string, boolean>>({});
  const docInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const formRef = useRef<HTMLFormElement>(null);

  const cooperationRoleOptions = useMemo(
    () =>
      roles
        // مدیر ارشد/مدیر/مشتری صاحب سایت یا مشتری‌اند، نه همکار
        .filter(
          (r) => !NON_PARTNER_ROLE_SLUGS.has((r.name ?? "").trim().toLowerCase())
        )
        .map((r) => ({ id: r.id, name: r.label, slug: r.name })),
    [roles]
  );

  // نقش پیش‌فرض زمینه همکاری (مثل «تامین‌کننده» در فرم طرف حساب فاکتور خرید) —
  // مشتق‌شده است تا با آمدن فهرست نقش‌ها، بدون effect دوباره‌رندر بسازیم
  const defaultCooperationRole = !isEditing && cooperationRoleId === null && defaultCooperationSlug
    ? cooperationRoleOptions.find(
        (o) => (o.slug ?? "").trim().toLowerCase() === defaultCooperationSlug
      )
    : undefined;
  const effectiveCooperationRoleId = cooperationRoleId ?? defaultCooperationRole?.id ?? null;
  const selectedCooperationRole = cooperationRoleOptions.find(
    (o) => o.id === effectiveCooperationRoleId
  );

  /**
   * مدارک لازم به تفکیک نقش همکاری — همان منبع مشترک فرم ایجاد کاربر
   * (`adminUserDocumentSlots`): پیک ۴ مدرک، تامین‌کننده ۳، فروشنده ۲ و ...
   * با تغییر نقش، دکمه‌های آپلود هم عوض می‌شوند.
   */
  const documentSlots = useMemo(
    () =>
      selectedCooperationRole
        ? adminUserDocumentSlots(
            selectedCooperationRole.slug ?? "",
            t,
            selectedCooperationRole.name
          )
        : [],
    [selectedCooperationRole, t]
  );

  function clearFieldError(key: SupplierCreateFieldKey) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateForm(): boolean {
    const errors: SupplierCreateFieldErrors = {};
    if (!fullName.trim()) {
      errors.full_name = t("checkout.validation.fullNameRequired");
    }
    // کد ملی نامعتبر پیام تست (Toast) می‌گیرد، نه متن زیر فیلد (مثل فرم کاربر)
    let nationalInvalid = false;
    let mobileInvalid = false;
    if (!nationalId.trim()) {
      errors.national_id = t("admin.validation.nationalIdRequired");
    } else if (!isValidIranNationalCode(nationalId.trim())) {
      toast.error(t("admin.validation.nationalIdInvalid"));
      nationalInvalid = true;
    }
    if (!shopName.trim()) {
      errors.shop_name = t("admin.validation.shopNameRequired");
    }
    if (effectiveCooperationRoleId == null || !selectedCooperationRole) {
      errors.cooperation = t("admin.validation.cooperationRequired");
    }
    if (!mobile.trim()) {
      errors.mobile = t("checkout.validation.mobileRequired");
    } else if (!isValidIranMobile(mobile)) {
      // مثل کد ملی: فرمت نامعتبر توست، نه متن زیر فیلد
      toast.error(t("admin.posIranianMobileInvalid"));
      mobileInvalid = true;
    }
    // ایمیل در ویرایش اجباری نیست (رکوردهای قدیمی ممکن است ایمیل نداشته باشند)
    if (!isEditing && !email.trim()) {
      errors.email = t("admin.validation.emailRequired");
    }
    if (!location.provinceName.trim()) {
      errors.province = t("checkout.validation.provinceRequired");
    }
    if (!location.cityName.trim()) {
      errors.city = t("checkout.validation.cityRequired");
    }
    if (!streetAddress.trim()) {
      errors.address = t("checkout.validation.addressRequired");
    }
    // مدارک فقط در ایجاد الزامی‌اند؛ در ویرایش از فرم مشاهدهٔ مدارک مدیریت می‌شوند
    const nextDocErrors: Record<string, boolean> = {};
    if (!isEditing) {
      if (!hideDocuments) {
        for (const slot of documentSlots) {
          if (!documents[slot.type]) nextDocErrors[slot.type] = true;
        }
      }
    }
    setDocErrors(nextDocErrors);
    if (
      nationalInvalid ||
      mobileInvalid ||
      Object.keys(errors).length > 0 ||
      Object.keys(nextDocErrors).length > 0
    ) {
      setFieldErrors(errors);
      return false;
    }
    setFieldErrors({});
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;

    // مدارک انتخاب‌شده در هر دو حالت ایجاد و ویرایش ارسال می‌شوند
    const selectedDocuments = documentSlots
      .filter((slot) => documents[slot.type])
      .map((slot) => ({
        label: adminUserDocumentSlotLabel(slot),
        url: URL.createObjectURL(documents[slot.type]!),
      }));

    try {
      if (editSupplier) {
        const body: UpdateAdminSupplierBody = {
          full_name: fullName.trim(),
          national_id: nationalId.trim(),
          shop_name: shopName.trim(),
          mobile: normalizeIranMobile(mobile),
          secondary_phone: secondaryPhone.trim() || undefined,
          email: email.trim() || undefined,
          cooperation_role_id: effectiveCooperationRoleId ?? undefined,
          province: location.provinceName.trim(),
          city: location.cityName.trim(),
          postal_code: postalCode.trim() || undefined,
          address: streetAddress.trim(),
          economic_code: economicCodeValue.trim() || undefined,
          bank_name: bankName.trim() || undefined,
          bank_account_name: bankAccountName.trim() || undefined,
          bank_card_number: bankCard.trim() || undefined,
          bank_iban: bankIban.trim() ? `IR${bankIban.trim()}` : undefined,
          documents: selectedDocuments.length > 0 ? selectedDocuments : undefined,
        };
        await update.mutateAsync({ id: editSupplier.id, body });
        toast.success(t("admin.supplierUpdated"));
        onCreated();
      } else {
        const body: CreateAdminSupplierBody = {
          full_name: fullName.trim(),
          national_id: nationalId.trim(),
          shop_name: shopName.trim(),
          mobile: normalizeIranMobile(mobile),
          secondary_phone: secondaryPhone.trim() || undefined,
          email: email.trim(),
          cooperation_role_id: effectiveCooperationRoleId!,
          cooperation_role_label: selectedCooperationRole!.name,
          province: location.provinceName.trim(),
          city: location.cityName.trim(),
          // شناسهٔ شهر برای مبدا انبار؛ نام شهر تنها برای محاسبهٔ ارسال کافی نیست
          city_id: location.cityId ?? undefined,
          postal_code: postalCode.trim() || undefined,
          address: streetAddress.trim(),
          economic_code: economicCodeValue.trim() || undefined,
          bank_name: bankName.trim() || undefined,
          bank_account_name: bankAccountName.trim() || undefined,
          bank_card_number: bankCard.trim() || undefined,
          bank_iban: bankIban.trim() ? `IR${bankIban.trim()}` : undefined,
          documents: selectedDocuments,
        };
        await create.mutateAsync(body);
        onCreated();
      }
    } catch (err) {
      const apiError = err as ApiError;
      const rawErrors = apiError.errors ?? {};
      // تکراری بودن موبایل / کد ملی / ایمیل مثل فرم ایجاد کاربر: Toast و بعد
      // فوکوس روی فیلد مربوطه تا اصلاحش سریع باشد.
      const mobileDuplicate = Boolean(rawErrors.mobile || rawErrors.phone);
      const nationalRawError = rawErrors.national_id?.[0] ?? "";
      const nationalDuplicate =
        nationalRawError.includes("قبلاً ثبت") ||
        /already (been )?taken/i.test(nationalRawError);
      const emailDuplicate = Boolean(rawErrors.email);
      if (mobileDuplicate || nationalDuplicate || emailDuplicate) {
        const messages: string[] = [];
        if (mobileDuplicate) messages.push(t("admin.userCreateMobileDuplicate"));
        if (nationalDuplicate) messages.push(t("admin.validation.nationalIdDuplicate"));
        if (emailDuplicate) messages.push(t("admin.userCreateEmailDuplicateForOther"));
        setFieldErrors({});
        toast.error(
          messages.length > 1 ? (
            <div className="flex flex-col gap-1">
              {messages.map((message) => (
                <span key={message}>{message}</span>
              ))}
            </div>
          ) : messages[0]
        );
        const selector = mobileDuplicate
          ? '[data-field="mobile"]'
          : nationalDuplicate
            ? '[data-field="national_id"]'
            : '[data-field="email"]';
        requestAnimationFrame(() => {
          const target = formRef.current?.querySelector<HTMLInputElement>(selector);
          target?.focus();
          target?.select();
        });
        return;
      }
      // پیام خطای بک‌اند (مثل «شهر انتخابی پیدا نشد») باید به کاربر برسد؛
      // پیش‌تر هر خطا به «خطای عمومی» تبدیل می‌شد و علت واقعی پنهان می‌ماند.
      const message = err instanceof Error ? err.message : "";
      toast.error(message || t("common.error"));
    }
  }

  const addressInvalid =
    Boolean(fieldErrors.address) && !streetAddress.trim();

  function docButtonClass(hasError: boolean, hasFile: boolean) {
    return `${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} ${
      hasError && !hasFile
        ? `border-red-500 text-red-500 dark:text-red-400 ${inlineErrorTextClass(localeDir)}`
        : ""
    }`;
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={`${ADMIN_USER_FORM_FILL_CLASS} admin-form-40`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {title ?? (isEditing ? t("admin.editSupplierTitle") : t("admin.createSupplierTitle"))}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={`${ADMIN_USER_CREATE_INNER_CLASS} admin-form-40-body`}>
          <div className={ADMIN_USER_CREATE_USER_BODY_CLASS}>
            {/* ردیف اول: نام کامل ۵fr · کد اقتصادی ۲٫۶fr (۱۴ رقم کامل دیده شود) ·
                موبایل، کد ملی و تماس اضطراری هر کدام ۱٫۸fr */}
            <div className="grid shrink-0 grid-cols-2 items-stretch gap-2 lg:grid-cols-[5.2fr_1.8fr_1.8fr_2.2fr_1.8fr]">
              <Input
                label={t("checkout.fullName")}
                value={fullName}
                error={fieldErrors.full_name}
                inlineError
                onErrorDismiss={() => clearFieldError("full_name")}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input
                data-field="mobile"
                label={t("admin.mobile")}
                value={formatMobileForDisplay(mobile, locale)}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel"
                contentCenter={locale === "fa"}
                inputClassName={locale === "fa" ? "text-center" : ""}
                error={fieldErrors.mobile}
                inlineError
                onErrorDismiss={() => clearFieldError("mobile")}
                onChange={(e) => {
                  // نمایش گروه‌بندی‌شده ۴-۳-۴ با ارقام بومی؛ state فقط رقم خالص
                  const { digits } = applyGroupedPhoneDisplay(e.currentTarget, locale);
                  setMobile(digits.slice(0, 11));
                }}
              />
              <Input
                data-field="national_id"
                label={t("admin.nationalId")}
                value={ensureDigitsForLocale(nationalId, locale)}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                contentCenter={locale === "fa"}
                inputClassName={locale === "fa" ? "text-center" : ""}
                error={fieldErrors.national_id}
                inlineError
                onErrorDismiss={() => clearFieldError("national_id")}
                onChange={(e) =>
                  setNationalId(
                    digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 10)
                  )
                }
              />
              <Input
                data-field="economic_code"
                label="کد اقتصادی"
                value={economicCodeValue}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                contentCenter={locale === "fa"}
                inputClassName={locale === "fa" ? "text-center" : ""}
                onChange={(e) =>
                  setEconomicCodeValue(
                    digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 14)
                  )
                }
              />
              <Input
                label={t("admin.secondaryPhone")}
                value={formatMobileForDisplay(secondaryPhone, locale)}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel"
                contentCenter={locale === "fa"}
                inputClassName={locale === "fa" ? "text-center" : ""}
                onChange={(e) => {
                  const { digits } = applyGroupedPhoneDisplay(e.currentTarget, locale);
                  setSecondaryPhone(digits.slice(0, 11));
                }}
              />
            </div>

            {/* ردیف دوم: نام فروشگاه ۴٫۵fr (۱٫۵fr آزادشدهٔ زمینه همکاری) ·
                زمینه همکاری ۱٫۵fr (نصف قبل) · ایمیل ۲٫۶۷fr تا دقیقاً هم‌عرض دو
                فیلد بالای خودش در ردیف اول (کد اقتصادی ۲ + تلفن اضطراری ۲ از ۱۳fr) باشد */}
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-3 lg:grid-cols-[4.5fr_1.5fr_2.67fr]">
              <Input
                label={t("admin.shopName")}
                value={shopName}
                error={fieldErrors.shop_name}
                inlineError
                onErrorDismiss={() => clearFieldError("shop_name")}
                onChange={(e) => setShopName(e.target.value)}
              />
              <SearchableSelect
                label={t("admin.cooperationField")}
                options={cooperationRoleOptions}
                value={selectedCooperationRole?.name ?? ""}
                selectedId={effectiveCooperationRoleId}
                error={fieldErrors.cooperation}
                inlineError
                onErrorDismiss={() => clearFieldError("cooperation")}
                onChange={(_n, id) => {
                  setCooperationRoleId(id != null ? Number(id) : null);
                  // مدارک نقش قبلی نباید در نقش جدید بمانند
                  setDocuments({});
                  setDocErrors({});
                }}
                required
              />
              <Input
                data-field="email"
                label={t("admin.email")}
                value={email}
                dir="ltr"
                type="email"
                error={fieldErrors.email}
                inlineError
                onErrorDismiss={() => clearFieldError("email")}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {/* ردیف سوم: اطلاعات بانکی — نام بانک ۳fr (لیست بازشوندهٔ قابل جستجو و تایپ آزاد)،
                نام صاحب حساب ۳fr، شماره کارت ۴fr، شماره شبا ۴fr (هم‌شکل فرم طرف حساب) */}
            <div className="grid shrink-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_4fr_4fr]">
              <SearchableSelect
                label="نام بانک"
                placeholder="انتخاب یا تایپ کنید"
                searchPlaceholder="جستجوی بانک…"
                options={BANK_OPTIONS}
                value={bankName}
                selectedId={bankName || null}
                allowCustom
                onChange={(name) => setBankName(name)}
              />
              <Input
                label="نام صاحب حساب"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
              />
              <Input
                label="شماره کارت"
                dir="ltr"
                inputMode="numeric"
                value={ensureDigitsForLocale(formatCardNumber(bankCard), locale)}
                onChange={(e) =>
                  setBankCard(
                    digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 16)
                  )
                }
              />
              <Input
                label="شماره شبا"
                dir="ltr"
                value={`IR - ${ensureDigitsForLocale(bankIban, locale)}`}
                onChange={(e) =>
                  setBankIban(
                    digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 24)
                  )
                }
              />
            </div>

            <ProvinceCityFields
              value={location}
              onChange={setLocation}
              className="shrink-0 gap-2"
              provinceError={fieldErrors.province}
              cityError={fieldErrors.city}
              inlineErrors
              onProvinceErrorDismiss={() => clearFieldError("province")}
              onCityErrorDismiss={() => clearFieldError("city")}
              trailingField={
                <Input
                  label={t("admin.postalCode")}
                  value={ensureDigitsForLocale(postalCode, locale)}
                  dir="ltr"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="postal-code"
                  className={NUMERIC_CENTER_INPUT_CLASS}
                  onChange={(e) =>
                    setPostalCode(
                      digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 10)
                    )
                  }
                />
              }
            />

            <div className="shrink-0 space-y-1">
              <label className="block text-sm font-dana-medium text-zinc-700 dark:text-white">
                {t("admin.address")}
                <span className="text-red-500 mr-1">*</span>
              </label>
              <textarea
                value={streetAddress}
                onFocus={() => {
                  if (fieldErrors.address) clearFieldError("address");
                }}
                onChange={(e) => {
                  setStreetAddress(e.target.value);
                  if (fieldErrors.address) clearFieldError("address");
                }}
                placeholder={
                  addressInvalid ? fieldErrors.address : undefined
                }
                aria-invalid={addressInvalid || undefined}
                className={`${ADMIN_USER_CREATE_USER_ADDRESS_CLASS} ${
                  addressInvalid
                    ? `border-red-500 placeholder:text-red-500 dark:placeholder:text-red-400 ${inlineErrorInputClass(localeDir)}`
                    : ""
                }`}
              />
            </div>
          </div>

          {/* دکمه‌های مدرک در ویرایش هم مثل فرم کاربر دیده می‌شوند؛ الزامشان فقط در ایجاد است */}
          {!hideDocuments && documentSlots.length > 0 && (
            <div className="shrink-0 space-y-1">
              {/* ورودی فایل مخفی برای هر نوع مدرک */}
              {documentSlots.map((slot) => (
                <input
                  key={`input-${slot.type}`}
                  ref={(el) => {
                    docInputRefs.current[slot.type] = el;
                  }}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    e.currentTarget.value = "";
                    setDocuments((prev) => {
                      const next = { ...prev };
                      if (f) next[slot.type] = f;
                      else delete next[slot.type];
                      return next;
                    });
                    if (f) {
                      setDocErrors((prev) => {
                        if (!prev[slot.type]) return prev;
                        const next = { ...prev };
                        delete next[slot.type];
                        return next;
                      });
                    }
                  }}
                />
              ))}
              <div
                className="grid shrink-0 items-stretch gap-2"
                style={{
                  gridTemplateColumns: `repeat(${documentSlots.length}, minmax(0, 1fr))`,
                }}
              >
                {documentSlots.map((slot) => (
                  <button
                    key={slot.type}
                    type="button"
                    onClick={() => docInputRefs.current[slot.type]?.click()}
                    className={docButtonClass(
                      Boolean(docErrors[slot.type]),
                      Boolean(documents[slot.type])
                    )}
                  >
                    {/* موبایل: برچسب کوتاه تا دکمه‌ها در یک ردیف بمانند */}
                    {documents[slot.type] ? (
                      <>
                        <span className="max-lg:hidden">
                          {t("admin.documentSelected", {
                            name: documents[slot.type]!.name,
                          })}
                        </span>
                        <span className="hidden max-lg:inline">
                          {t("admin.documentSelectedShort")}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="max-lg:hidden">{slot.label}</span>
                        <span className="hidden max-lg:inline">
                          {slot.shortLabel}
                        </span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="shrink-0">
            <button
              type="submit"
              disabled={isEditing ? update.isPending : create.isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {(isEditing ? update.isPending : create.isPending) ? (
                <AdminLoadingState variant="dots" className="min-h-6" />
              ) : isEditing ? (
                (submitLabel ?? t("common.save"))
              ) : (
                (submitLabel ?? t("admin.addSupplier"))
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
