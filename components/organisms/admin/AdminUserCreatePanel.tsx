"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import { useAdminRoles } from "@/hooks/queries/use-admin-roles";
import {
  useCreateAdminUser,
  useCreateAdminUserWithDocuments,
  useUpdateAdminUser,
  type CreateAdminUserBody,
  type AdminUserProfile,
  type CreatedAdminUser,
} from "@/hooks/queries/use-admin-users";
import { adminUserRoleLabel } from "@/lib/admin-user-display";
import { digitsOnly } from "@/lib/digits-only";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import { inlineErrorInputClass } from "@/lib/i18n/inline-error-align";
import {
  ADMIN_USER_CREATE_FIELD_BORDER_CLASS,
  ADMIN_USER_CREATE_USER_ADDRESS_CLASS,
  ADMIN_USER_CREATE_USER_BODY_CLASS,
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_DIVIDER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";

interface AdminUserCreatePanelProps {
  onBack: () => void;
  /** کاربر تازه‌ای که ثبت شد (در حالت POS برای ادامه فاکتور استفاده می‌شود) */
  onCreated: (user?: CreatedAdminUser) => void;
  /** مقادیر اولیه از فرم فراخوان (مثلاً POS: نام/موبایل خریدار) */
  initialValues?: { name?: string; mobile?: string };
  /** مشتری موجود برای ویرایش از فرم POS */
  editUser?: AdminUserProfile;
  /** متن دکمه ثبت — در حالت POS «ایجاد مشتری و ادامه فروش» */
  submitLabel?: string;
  /** (deprecated) قبلاً ایمیل/رمز را اختیاری می‌کرد؛ حالا در همه حالت‌ها اختیاری‌اند - برای سازگاری POS حفظ شده */
  optionalCredentials?: boolean;
}

type UserCreateFieldKey =
  | "name"
  | "mobile"
  | "national_code"
  | "email"
  | "password"
  | "password_confirmation"
  | "shop_name"
  | "province"
  | "city"
  | "postal_code"
  | "address";

type UserCreateFieldErrors = Partial<Record<UserCreateFieldKey, string>>;
type ApiError = Error & { status?: number; errors?: Record<string, string[]> };

function mapFieldErrors(errors: Record<string, string[]>): UserCreateFieldErrors {
  const fields: Record<string, UserCreateFieldKey> = {
    name: "name", mobile: "mobile", phone: "mobile", email: "email",
    national_code: "national_code", password: "password",
    password_confirmation: "password_confirmation",
    shop_name: "shop_name", province: "province",
    city: "city", postal_code: "postal_code",
    street_address: "address", address: "address",
  };
  const mapped: UserCreateFieldErrors = {};
  for (const [key, messages] of Object.entries(errors)) {
    const field = fields[key];
    if (field && messages[0]) mapped[field] = messages[0];
  }
  return mapped;
}

function mapCreateError(
  err: unknown,
  t: (key: string) => string
): string {
  const message = err instanceof Error ? err.message : "";
  if (message.includes("duplicate_email")) return t("admin.userCreateEmailDuplicate");
  if (message.includes("duplicate_mobile")) return t("admin.userCreateMobileDuplicate");
  if (message.includes("invalid_user_input")) return t("admin.userCreateValidation");
  return message || t("common.error");
}

/** ردیف اول فرم ایجاد کاربر — نام/موبایل/کد ملی/نقش */
const USER_CREATE_ROW_IDENTITY_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-2 sm:grid-cols-4";
/** ردیف دوم فرم ایجاد کاربر — ایمیل/رمز/تکرار رمز */
const USER_CREATE_ROW_CREDENTIALS_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-3";
/** ردیف دوم در حالت همکاری — نام فروشگاه 40%، ایمیل 30%، رمز و تکرار هرکدام 15% */
const USER_CREATE_ROW_CREDENTIALS_PARTNER_MODIFIER = "sm:grid-cols-[40fr_30fr_15fr_15fr]";
/** ردیف دکمه‌های آپلود مدارک — همه در یک ردیف، عرض مساوی بین دکمه‌ها */
const USER_CREATE_DOC_BUTTONS_CLASS = "grid shrink-0 items-stretch gap-2 grid-cols-2";

export function AdminUserCreatePanel({
  onBack,
  onCreated,
  initialValues,
  editUser,
  submitLabel,
}: AdminUserCreatePanelProps) {
  const { t, dir: localeDir, locale } = useLocale();
  const create = useCreateAdminUser();
  const createWithDocs = useCreateAdminUserWithDocuments();
  const update = useUpdateAdminUser();
  const isEditing = Boolean(editUser);

  const [name, setName] = useState(editUser?.name ?? initialValues?.name ?? "");
  const [email, setEmail] = useState(editUser?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [nationalCode, setNationalCode] = useState(editUser?.national_code ?? "");
  const [mobile, setMobile] = useState(editUser?.mobile ?? initialValues?.mobile ?? "");
  const [role, setRole] = useState<string>("user");
  const [shopName, setShopName] = useState("");
  const { data: systemRoles } = useAdminRoles();
  const [location, setLocation] = useState<ProvinceCityValue>(() => ({
    provinceId: editUser?.province_id ?? null,
    provinceName: editUser?.province ?? "",
    cityName: editUser?.city ?? "",
    cityId: editUser?.city_id ?? null,
  }));
  const [postalCode, setPostalCode] = useState(editUser?.postal_code ?? "");
  const [streetAddress, setStreetAddress] = useState(editUser?.street_address ?? "");
  const [fieldErrors, setFieldErrors] = useState<UserCreateFieldErrors>({});

  // نقش‌های سیستمی — همه به‌جز مدیر ارشد (کاربر عادی نقش پیش‌فرض است)
  const roleOptions = useMemo(() => {
    const roles = (systemRoles ?? [])
      .filter((r) => r.name !== "super_admin" && r.name !== "admin")
      .map((r) => ({ id: r.name, name: r.label || adminUserRoleLabel(r.name, t) }));
    // «مشتری» فقط نام نمایشی نقش user است — دوباره تزریق نمی‌شود
    if (!roles.some((r) => r.id === "user")) {
      roles.unshift({ id: "user", name: adminUserRoleLabel("user", t) });
    }
    return roles;
  }, [systemRoles, t]);

  /** نقش‌های همکاری که رکورد تامین‌کننده می‌سازند — فروشنده/تامین‌کننده */
  const isPartnerRole = !isEditing && (role === "seller" || role === "supplier");
  /** نقش پیک — مدارک وسیله نقلیه/گواهینامه */
  const isCourierRole = !isEditing && role === "courier";
  /** مدارک انتخاب‌شده به تفکیک نوع */
  const [documents, setDocuments] = useState<Record<string, File>>({});

  const docInputRefs = {
    national_card: useRef<HTMLInputElement>(null),
    birth_certificate: useRef<HTMLInputElement>(null),
    business_license: useRef<HTMLInputElement>(null),
    vehicle_card: useRef<HTMLInputElement>(null),
    driving_license: useRef<HTMLInputElement>(null),
  };

  /** نقش‌های دیگر (غیر همکاری/پیک) — مدارک شناسایی اختیاری */
  const showIdentityDocs = !isEditing && !isPartnerRole && !isCourierRole && role !== "user";

  function setDocument(type: string, file: File | null) {
    setDocuments((prev) => {
      const next = { ...prev };
      if (file) next[type] = file;
      else delete next[type];
      return next;
    });
  }
  const emailField = (
    <Input
      label={t("admin.email")}
      value={email}
      dir="ltr"
      type="email"
      autoComplete="off"
      error={fieldErrors.email}
      inlineError
      onErrorDismiss={() => clearFieldError("email")}
      onChange={(e) => setEmail(e.target.value)}
      className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
    />
  );

  function clearFieldError(key: UserCreateFieldKey) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateForm(): boolean {
    const errors: UserCreateFieldErrors = {};
    if (!name.trim()) {
      errors.name = t("checkout.validation.fullNameRequired");
    }
    if (!mobile.trim()) {
      errors.mobile = t("checkout.validation.mobileRequired");
    }
    // کد ملی اختیاری — اگر وارد شد باید ۱۰ رقم معتبر باشد
    if (nationalCode.trim() && !/^[0-9]{10}$/.test(nationalCode.trim())) {
      errors.national_code = t("admin.validation.nationalIdInvalid");
    }
    if (postalCode.trim() && !/^\d{10}$/.test(postalCode.trim())) {
      errors.postal_code = t("admin.validation.postalCodeInvalid");
    }
    // ایمیل اختیاری — اما اگر وارد شد، رمز و تکرارش اجباری است
    if (!isEditing && email.trim()) {
      if (!password.trim()) {
        errors.password = t("auth.validation.passwordRequired");
      }
      if (!confirmPassword.trim()) {
        errors.password_confirmation = t("auth.validation.confirmPasswordRequired");
      } else if (password.trim() !== confirmPassword.trim()) {
        errors.password_confirmation = t("auth.passwordMismatch");
      }
    }
    if (isPartnerRole && !shopName.trim()) {
      errors.shop_name = t("admin.validation.shopNameRequired");
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return false;
    }
    setFieldErrors({});
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;

    const body: CreateAdminUserBody = {
      name: name.trim(),
      email: isEditing ? email.trim() || null : email.trim() || undefined,
      password: password.trim() || undefined,
      password_confirmation: confirmPassword.trim() || undefined,
      national_code: isEditing ? nationalCode.trim() || null : nationalCode.trim() || undefined,
      mobile: mobile.trim(),
      province_id: isEditing ? location.provinceId : undefined,
      city_id: isEditing ? location.cityId : undefined,
      province: location.provinceName.trim() || undefined,
      city: location.cityName.trim() || undefined,
      postal_code: isEditing ? postalCode.trim() || null : postalCode.trim() || undefined,
      street_address: isEditing ? streetAddress.trim() || null : streetAddress.trim() || undefined,
      role,
      shop_name: isPartnerRole ? shopName.trim() : undefined,
    };

    try {
      const hasDocuments = Object.keys(documents).length > 0;
      const savedUser = editUser
        ? await update.mutateAsync({ userId: editUser.id, body })
        : hasDocuments
          ? await createWithDocs.mutateAsync({ body, documents })
          : await create.mutateAsync(body);
      onCreated(savedUser);
    } catch (err) {
      const apiError = err as ApiError;
      const rawErrors = apiError.errors ?? {};
      // شماره موبایل تکراری — به‌جای زیر فیلد، با Toast نمایش داده می‌شود
      if (rawErrors.mobile || rawErrors.phone) {
        setFieldErrors({});
        toast.error(t("admin.userCreateMobileDuplicate"));
        return;
      }
      const errors = Object.keys(rawErrors).length > 0 ? mapFieldErrors(rawErrors) : {};
      if (apiError.status === 422 && Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      toast.error(mapCreateError(err, t));
    }
  }

  const addressInvalid =
    Boolean(fieldErrors.address) && !streetAddress.trim();

  /** استایل دکمه آپلود مدرک — قرمز در صورت خطا بدون فایل */
  function docButtonClass(hasFile: boolean) {
    return `${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} ${
      !hasFile && showDocError
        ? "border-red-500 text-red-500 dark:text-red-400"
        : ""
    }`;
  }
  const showDocError = false; // مدارک در ایجاد کاربر اختیاری‌اند

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={ADMIN_USER_FORM_FILL_CLASS}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {isEditing ? t("admin.editUserTitle") : t("admin.createUserTitle")}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          <div className={ADMIN_USER_CREATE_USER_BODY_CLASS}>
            <div
              className={`${USER_CREATE_ROW_IDENTITY_CLASS} ${
                isEditing ? "sm:grid-cols-4" : ""
              }`}
            >
              <Input
                label={t("checkout.fullName")}
                value={name}
                requiredMark
                error={fieldErrors.name}
                inlineError
                onErrorDismiss={() => clearFieldError("name")}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                label={t("admin.mobile")}
                value={ensureDigitsForLocale(mobile, locale)}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel"
                requiredMark
                error={fieldErrors.mobile}
                inlineError
                onErrorDismiss={() => clearFieldError("mobile")}
                onChange={(e) =>
                  setMobile(digitsOnly(normalizeAmountDigits(e.target.value)))
                }
              />
              <Input
                label={t("admin.nationalId")}
                value={ensureDigitsForLocale(nationalCode, locale)}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                error={fieldErrors.national_code}
                inlineError
                onErrorDismiss={() => clearFieldError("national_code")}
                onChange={(e) =>
                  setNationalCode(
                    digitsOnly(normalizeAmountDigits(e.target.value))
                  )
                }
                className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
              />
              {isEditing && emailField}
              {!isEditing && (
                <SearchableSelect
                  label={t("admin.role")}
                  options={roleOptions}
                  value={roleOptions.find((o) => o.id === role)?.name ?? ""}
                  selectedId={role}
                  onChange={(_n, id) => {
                    const nextRole = typeof id === "string" ? id : "user";
                    setRole(nextRole);
                    setDocuments({});
                    if (fieldErrors.shop_name) clearFieldError("shop_name");
                  }}
                  required
                />
              )}
            </div>

            {!isEditing && (
              <div
                className={`${
                  isPartnerRole
                    ? USER_CREATE_ROW_CREDENTIALS_PARTNER_MODIFIER
                    : USER_CREATE_ROW_CREDENTIALS_CLASS
                }`}
              >
                {isPartnerRole && (
                  <Input
                    label={t("admin.shopName")}
                    value={shopName}
                    requiredMark
                    error={fieldErrors.shop_name}
                    inlineError
                    onErrorDismiss={() => clearFieldError("shop_name")}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                )}
                {emailField}
                <Input
                  label={t("auth.passwordLabel")}
                  value={password}
                  dir="ltr"
                  type="password"
                  autoComplete="new-password"
                  error={fieldErrors.password}
                  inlineError
                  onErrorDismiss={() => clearFieldError("password")}
                  onChange={(e) => setPassword(e.target.value)}
                  className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
                />
                <Input
                  label={t("auth.confirmPassword")}
                  value={confirmPassword}
                  dir="ltr"
                  type="password"
                  autoComplete="new-password"
                  error={fieldErrors.password_confirmation}
                  inlineError
                  onErrorDismiss={() => clearFieldError("password_confirmation")}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
                />
              </div>
            )}

            {/* دکمه‌های آپلود مدارک — همه در یک ردیف با عرض مساوی */}
            {!isEditing && (isPartnerRole || isCourierRole || showIdentityDocs) && (
              <div className={USER_CREATE_DOC_BUTTONS_CLASS}>
                <input
                  ref={docInputRefs.national_card}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDocument("national_card_front", f);
                  }}
                />
                <input
                  ref={docInputRefs.birth_certificate}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDocument("birth_certificate", f);
                  }}
                />
                <input
                  ref={docInputRefs.business_license}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDocument("business_license", f);
                  }}
                />
                <input
                  ref={docInputRefs.vehicle_card}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDocument("vehicle_card", f);
                  }}
                />
                <input
                  ref={docInputRefs.driving_license}
                  type="file"
                  accept="image/*,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDocument("driving_license", f);
                  }}
                />
                {(isPartnerRole || isCourierRole) && (
                  <button
                    type="button"
                    onClick={() => docInputRefs.business_license.current?.click()}
                    className={docButtonClass(Boolean(documents.business_license))}
                  >
                    {documents.business_license
                      ? t("admin.documentSelected", { name: documents.business_license.name })
                      : t("admin.uploadBusinessLicense")}
                  </button>
                )}
                {!isPartnerRole && !isCourierRole && (
                  <>
                    <button
                      type="button"
                      onClick={() => docInputRefs.birth_certificate.current?.click()}
                      className={docButtonClass(Boolean(documents.birth_certificate))}
                    >
                      {documents.birth_certificate
                        ? t("admin.documentSelected", { name: documents.birth_certificate.name })
                        : t("admin.uploadBirthCertificate")}
                    </button>
                    <button
                      type="button"
                      onClick={() => docInputRefs.national_card.current?.click()}
                      className={docButtonClass(Boolean(documents.national_card_front))}
                    >
                      {documents.national_card_front
                        ? t("admin.documentSelected", { name: documents.national_card_front.name })
                        : t("admin.uploadNationalCard")}
                    </button>
                  </>
                )}
                {isPartnerRole && (
                  <button
                    type="button"
                    onClick={() => docInputRefs.national_card.current?.click()}
                    className={docButtonClass(Boolean(documents.national_card_front))}
                  >
                    {documents.national_card_front
                      ? t("admin.documentSelected", { name: documents.national_card_front.name })
                      : t("admin.uploadNationalCard")}
                  </button>
                )}
                {isCourierRole && (
                  <>
                    <button
                      type="button"
                      onClick={() => docInputRefs.vehicle_card.current?.click()}
                      className={docButtonClass(Boolean(documents.vehicle_card))}
                    >
                      {documents.vehicle_card
                        ? t("admin.documentSelected", { name: documents.vehicle_card.name })
                        : t("admin.uploadVehicleCard")}
                    </button>
                    <button
                      type="button"
                      onClick={() => docInputRefs.driving_license.current?.click()}
                      className={docButtonClass(Boolean(documents.driving_license))}
                    >
                      {documents.driving_license
                        ? t("admin.documentSelected", { name: documents.driving_license.name })
                        : t("admin.uploadDrivingLicense")}
                    </button>
                  </>
                )}
              </div>
            )}

            <ProvinceCityFields
              value={location}
              onChange={setLocation}
              className="shrink-0"
              provinceError={fieldErrors.province}
              cityError={fieldErrors.city}
              inlineErrors
              onProvinceErrorDismiss={() => clearFieldError("province")}
              onCityErrorDismiss={() => clearFieldError("city")}
              requiredStars={false}
              trailingField={
                <Input
                  label={t("admin.postalCode")}
                  value={ensureDigitsForLocale(postalCode, locale)}
                  dir="ltr"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="postal-code"
                  error={fieldErrors.postal_code}
                  inlineError
                  contentCenter={locale === "fa"}
                  inputClassName={locale === "fa" ? "text-center" : ""}
                  onErrorDismiss={() => clearFieldError("postal_code")}
                  onChange={(e) => {
                    const digits = digitsOnly(normalizeAmountDigits(e.target.value));
                    setPostalCode(digits.slice(0, 10));
                    if (fieldErrors.postal_code) clearFieldError("postal_code");
                  }}
                />
              }
            />

            <div className="flex min-h-0 flex-1 flex-col gap-1">
              <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
                {t("admin.address")}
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

          <div className={`shrink-0 border-t pt-2 ${ADMIN_USER_DIVIDER_CLASS}`}>
            <button
              type="submit"
              disabled={create.isPending || createWithDocs.isPending || update.isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {create.isPending || createWithDocs.isPending || update.isPending
                ? t("common.saving")
                : submitLabel ?? t("admin.addUser")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
