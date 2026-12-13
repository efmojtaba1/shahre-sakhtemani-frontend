"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { toast } from "react-toastify";
import { useEffect, useMemo, useRef, useState } from "react";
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
  inlineErrorInputClass,
  inlineErrorTextClass,
} from "@/lib/i18n/inline-error-align";
import { digitsOnly } from "@/lib/digits-only";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_ADDRESS_CLASS,
  ADMIN_USER_CREATE_BODY_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";
import { applyGroupedPhoneDisplay } from "@/lib/phone-input-display";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";

const NATIONAL_DOC_LABEL = "کارت ملی";
const BUSINESS_DOC_LABEL = "مجوز کسب‌وکار";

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
  | "address"
  | "national_doc"
  | "business_doc";

type SupplierCreateFieldErrors = Partial<
  Record<SupplierCreateFieldKey, string>
>;

interface AdminSupplierCreatePanelProps {
  onBack: () => void;
  onCreated: () => void;
  /** حالت ویرایش — رکورد موجود فرم را پیش‌پر می‌کند و به‌جای POST، PATCH می‌زند */
  editSupplier?: MockSupplierApplication;
}

function useDocumentFile() {
  const [file, setFile] = useState<File | null>(null);
  const url = useMemo(
    () => (file ? URL.createObjectURL(file) : ""),
    [file]
  );

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [url]);

  return { file, setFile, url };
}

export function AdminSupplierCreatePanel({
  onBack,
  onCreated,
  editSupplier,
}: AdminSupplierCreatePanelProps) {
  const { t, dir: localeDir, locale } = useLocale();
  const create = useCreateAdminSupplier();
  const update = useUpdateAdminSupplier();
  const isEditing = Boolean(editSupplier);
  const { data: roles = [] } = useAdminRoles();

  const [fullName, setFullName] = useState(editSupplier?.full_name ?? "");
  const [nationalId, setNationalId] = useState(editSupplier?.national_id ?? "");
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
  const [streetAddress, setStreetAddress] = useState(
    editSupplier?.address ?? editSupplier?.street_address ?? ""
  );
  const [fieldErrors, setFieldErrors] = useState<SupplierCreateFieldErrors>(
    {}
  );
  const [submitError, setSubmitError] = useState<string | null>(null);

  const national = useDocumentFile();
  const business = useDocumentFile();
  const nationalInputRef = useRef<HTMLInputElement>(null);
  const businessInputRef = useRef<HTMLInputElement>(null);

  const cooperationRoleOptions = useMemo(
    () =>
      roles
        // نقش سیستمی مدیر ارشد در فهرست همکاری نمی‌آید (صاحب سایت است، نه همکار)
        .filter((r) => r.name !== "admin" && r.name !== "super_admin")
        .map((r) => ({ id: r.id, name: r.label })),
    [roles]
  );

  const selectedCooperationRole = cooperationRoleOptions.find(
    (o) => o.id === cooperationRoleId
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
    if (!nationalId.trim()) {
      errors.national_id = t("admin.validation.nationalIdRequired");
    }
    if (!shopName.trim()) {
      errors.shop_name = t("admin.validation.shopNameRequired");
    }
    if (cooperationRoleId == null || !selectedCooperationRole) {
      errors.cooperation = t("admin.validation.cooperationRequired");
    }
    if (!mobile.trim()) {
      errors.mobile = t("checkout.validation.mobileRequired");
    } else if (!isValidIranMobile(mobile)) {
      errors.mobile = t("admin.posIranianMobileInvalid");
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
    if (!isEditing) {
      if (!national.file) {
        errors.national_doc = t("admin.validation.nationalDocRequired");
      }
      if (!business.file) {
        errors.business_doc = t("admin.validation.businessDocRequired");
      }
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitError(null);
      return false;
    }
    setFieldErrors({});
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;

    try {
      if (editSupplier) {
        const body: UpdateAdminSupplierBody = {
          full_name: fullName.trim(),
          national_id: nationalId.trim(),
          shop_name: shopName.trim(),
          mobile: normalizeIranMobile(mobile),
          secondary_phone: secondaryPhone.trim() || undefined,
          email: email.trim() || undefined,
          cooperation_role_id: cooperationRoleId ?? undefined,
          province: location.provinceName.trim(),
          city: location.cityName.trim(),
          postal_code: postalCode.trim() || undefined,
          address: streetAddress.trim(),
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
          cooperation_role_id: cooperationRoleId!,
          cooperation_role_label: selectedCooperationRole!.name,
          province: location.provinceName.trim(),
          city: location.cityName.trim(),
          // شناسهٔ شهر برای مبدا انبار؛ نام شهر تنها برای محاسبهٔ ارسال کافی نیست
          city_id: location.cityId ?? undefined,
          postal_code: postalCode.trim() || undefined,
          address: streetAddress.trim(),
          documents: [
            { label: NATIONAL_DOC_LABEL, url: national.url! },
            { label: BUSINESS_DOC_LABEL, url: business.url! },
          ],
        };
        await create.mutateAsync(body);
        onCreated();
      }
    } catch (err) {
      // پیام خطای بک‌اند (مثل «شهر انتخابی پیدا نشد») باید به کاربر برسد؛
      // پیش‌تر هر خطا به «خطای عمومی» تبدیل می‌شد و علت واقعی پنهان می‌ماند.
      const message = err instanceof Error ? err.message : "";
      setSubmitError(
        message.includes("invalid_supplier_input")
          ? t("admin.supplierCreateValidation")
          : message || t("common.error")
      );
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
      onSubmit={handleSubmit}
      noValidate
      className={ADMIN_USER_FORM_FILL_CLASS}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {isEditing ? t("admin.editSupplierTitle") : t("admin.createSupplierTitle")}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {submitError && (
            <p className="shrink-0 text-sm font-dana text-red-500">{submitError}</p>
          )}

          <div className={ADMIN_USER_CREATE_BODY_CLASS}>
            {/* ردیف اول: هر فیلد ۳fr — نام کامل، موبایل، کد ملی و در انتها تماس اضطراری */}
            <div className="grid shrink-0 grid-cols-2 items-stretch gap-2 lg:grid-cols-[3fr_3fr_3fr_3fr]">
              <Input
                label={t("checkout.fullName")}
                value={fullName}
                error={fieldErrors.full_name}
                inlineError
                onErrorDismiss={() => clearFieldError("full_name")}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input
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

            {/* ردیف دوم: هر فیلد ۳fr */}
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-3 lg:grid-cols-[3fr_3fr_3fr]">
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
                selectedId={cooperationRoleId}
                error={fieldErrors.cooperation}
                inlineError
                onErrorDismiss={() => clearFieldError("cooperation")}
                onChange={(_n, id) =>
                  setCooperationRoleId(id != null ? Number(id) : null)
                }
                required
              />
              <Input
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
                className={`${ADMIN_USER_CREATE_ADDRESS_CLASS} ${
                  addressInvalid
                    ? `border-red-500 placeholder:text-red-500 dark:placeholder:text-red-400 ${inlineErrorInputClass(localeDir)}`
                    : ""
                }`}
              />
            </div>
          </div>

          {/* مدارک فقط در ایجاد؛ در ویرایش از فرم مشاهدهٔ مدارک مدیریت می‌شوند */}
          {!isEditing && (
          <div className="grid shrink-0 gap-2 sm:grid-cols-2">
            <input
              ref={nationalInputRef}
              type="file"
              accept="image/*,.pdf"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                national.setFile(f ?? null);
                if (f) clearFieldError("national_doc");
              }}
            />
            <input
              ref={businessInputRef}
              type="file"
              accept="image/*,.pdf"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                business.setFile(f ?? null);
                if (f) clearFieldError("business_doc");
              }}
            />
            <button
              type="button"
              onClick={() => nationalInputRef.current?.click()}
              className={docButtonClass(
                Boolean(fieldErrors.national_doc),
                Boolean(national.file)
              )}
            >
              {fieldErrors.national_doc && !national.file
                ? fieldErrors.national_doc
                : national.file
                  ? t("admin.documentSelected", { name: national.file.name })
                  : t("admin.uploadNationalCard")}
            </button>
            <button
              type="button"
              onClick={() => businessInputRef.current?.click()}
              className={docButtonClass(
                Boolean(fieldErrors.business_doc),
                Boolean(business.file)
              )}
            >
              {fieldErrors.business_doc && !business.file
                ? fieldErrors.business_doc
                : business.file
                  ? t("admin.documentSelected", { name: business.file.name })
                  : t("admin.uploadBusinessLicense")}
            </button>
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
                t("common.save")
              ) : (
                t("admin.addSupplier")
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
