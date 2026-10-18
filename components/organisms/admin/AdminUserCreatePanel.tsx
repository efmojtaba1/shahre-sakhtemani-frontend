"use client";

import { useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import {
  useCreateAdminUser,
  type CreateAdminUserBody,
  type CreatedAdminUser,
} from "@/hooks/queries/use-admin-users";
import { adminUserRoleLabel } from "@/lib/admin-user-display";
import { digitsOnly } from "@/lib/digits-only";
import { inlineErrorInputClass } from "@/lib/i18n/inline-error-align";
import {
  ADMIN_USER_CREATE_FIELD_BORDER_CLASS,
  ADMIN_USER_CREATE_USER_ADDRESS_CLASS,
  ADMIN_USER_CREATE_USER_BODY_CLASS,
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_GRID_3_CLASS,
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
  /** متن دکمه ثبت — در حالت POS «ایجاد مشتری و ادامه فروش» */
  submitLabel?: string;
  /** ایمیل/رمز اختیاری — حالت POS: مشتری حضوری ممکن است حساب کاربری کامل نداشته باشد */
  optionalCredentials?: boolean;
}

type UserCreateFieldKey =
  | "name"
  | "mobile"
  | "email"
  | "password"
  | "shop_name"
  | "province"
  | "city"
  | "address";

type UserCreateFieldErrors = Partial<Record<UserCreateFieldKey, string>>;
type ApiError = Error & { status?: number; errors?: Record<string, string[]> };

function mapFieldErrors(errors: Record<string, string[]>): UserCreateFieldErrors {
  const fields: Record<string, UserCreateFieldKey> = {
    name: "name", mobile: "mobile", phone: "mobile", email: "email",
    password: "password", shop_name: "shop_name", province: "province",
    city: "city", street_address: "address", address: "address",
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

const GRID_ROW_3_CLASS =
  "grid shrink-0 items-stretch gap-2 sm:grid-cols-3";
const GRID_ROW_2_CLASS =
  "grid shrink-0 items-stretch gap-2 sm:grid-cols-2";

const EMPTY_LOCATION: ProvinceCityValue = {
  provinceId: null,
  provinceName: "",
  cityName: "",
  cityId: null,
};

export function AdminUserCreatePanel({
  onBack,
  onCreated,
  initialValues,
  submitLabel,
  optionalCredentials = false,
}: AdminUserCreatePanelProps) {
  const { t, dir: localeDir } = useLocale();
  const create = useCreateAdminUser();

  const [name, setName] = useState(initialValues?.name ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mobile, setMobile] = useState(initialValues?.mobile ?? "");
  const [role, setRole] = useState<"customer" | "supplier">("customer");
  const [shopName, setShopName] = useState("");
  const [location, setLocation] = useState<ProvinceCityValue>(EMPTY_LOCATION);
  const [postalCode, setPostalCode] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [fieldErrors, setFieldErrors] = useState<UserCreateFieldErrors>({});

  const roleOptions = useMemo(
    () => [
      { id: "customer", name: adminUserRoleLabel("customer", t) },
      { id: "supplier", name: adminUserRoleLabel("supplier", t) },
    ],
    [t]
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
    // در حالت POS ایمیل/رمز اختیاری‌اند — مشتری حضوری حساب کامل نمی‌خواهد
    if (!optionalCredentials && !email.trim()) {
      errors.email = t("admin.validation.emailRequired");
    }
    if (!optionalCredentials && !password.trim()) {
      errors.password = t("auth.validation.passwordRequired");
    }
    if (role === "supplier" && !shopName.trim()) {
      errors.shop_name = t("admin.validation.shopNameRequired");
    }
    if (!optionalCredentials && !location.provinceName.trim()) {
      errors.province = t("checkout.validation.provinceRequired");
    }
    if (!optionalCredentials && !location.cityName.trim()) {
      errors.city = t("checkout.validation.cityRequired");
    }
    if (!optionalCredentials && !streetAddress.trim()) {
      errors.address = t("checkout.validation.addressRequired");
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
      email: email.trim() || undefined,
      password: password.trim() || undefined,
      mobile: mobile.trim(),
      role,
      province: location.provinceName.trim() || undefined,
      city: location.cityName.trim() || undefined,
      postal_code: postalCode.trim() || undefined,
      street_address: streetAddress.trim() || undefined,
      shop_name: role === "supplier" ? shopName.trim() : undefined,
    };

    try {
      const createdUser = await create.mutateAsync(body);
      onCreated(createdUser);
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

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={ADMIN_USER_FORM_FILL_CLASS}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {t("admin.createUserTitle")}
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          <div className={ADMIN_USER_CREATE_USER_BODY_CLASS}>
            <div className={GRID_ROW_3_CLASS}>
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
                value={mobile}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel"
                requiredMark
                error={fieldErrors.mobile}
                inlineError
                onErrorDismiss={() => clearFieldError("mobile")}
                onChange={(e) => setMobile(digitsOnly(e.target.value))}
              />
              <SearchableSelect
                label={t("admin.role")}
                options={roleOptions}
                value={roleOptions.find((o) => o.id === role)?.name ?? ""}
                selectedId={role}
                onChange={(_n, id) =>
                  setRole(id === "supplier" ? "supplier" : "customer")
                }
                required
              />
            </div>

            {role === "supplier" && (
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

            <div className={GRID_ROW_2_CLASS}>
              <Input
                label={
                  optionalCredentials
                    ? `${t("admin.email")} (${t("common.optional")})`
                    : t("admin.email")
                }
                value={email}
                requiredMark={!optionalCredentials}
                dir="ltr"
                type="email"
                autoComplete="off"
                error={fieldErrors.email}
                inlineError
                onErrorDismiss={() => clearFieldError("email")}
                onChange={(e) => setEmail(e.target.value)}
                className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
              />
              <Input
                label={
                  optionalCredentials
                    ? `${t("auth.passwordLabel")} (${t("common.optional")})`
                    : t("auth.passwordLabel")
                }
                value={password}
                requiredMark={!optionalCredentials}
                dir="ltr"
                type="password"
                autoComplete="new-password"
                error={fieldErrors.password}
                inlineError
                onErrorDismiss={() => clearFieldError("password")}
                onChange={(e) => setPassword(e.target.value)}
                className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
              />
            </div>

            <ProvinceCityFields
              value={location}
              onChange={setLocation}
              className="shrink-0"
              provinceError={fieldErrors.province}
              cityError={fieldErrors.city}
              inlineErrors
              onProvinceErrorDismiss={() => clearFieldError("province")}
              onCityErrorDismiss={() => clearFieldError("city")}
              requiredStars={!optionalCredentials}
              trailingField={
                <Input
                  label={t("admin.postalCode")}
                  value={postalCode}
                  dir="ltr"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="postal-code"
                  onChange={(e) => setPostalCode(digitsOnly(e.target.value))}
                />
              }
            />

            <div className="flex min-h-0 flex-1 flex-col gap-1">
              <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
                {t("admin.address")}
                {!optionalCredentials && (
                  <span className="text-red-500 mr-1">*</span>
                )}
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
              disabled={create.isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {create.isPending
                ? t("common.saving")
                : submitLabel ?? t("admin.addUser")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
