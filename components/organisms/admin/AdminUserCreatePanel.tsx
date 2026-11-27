"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "react-toastify";
import { Input } from "@/components/atoms/Input";
import { Icon } from "@/components/atoms/Icon";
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
import { adminUserRoleLabel, isAdminCourierRole } from "@/lib/admin-user-display";
import { digitsOnly } from "@/lib/digits-only";
import { focusFirstEmptyFormField } from "@/lib/form-field-focus";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import {
  applyGroupedPhoneDisplay,
  phoneDisplayValue,
} from "@/lib/phone-input-display";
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
  /** فوکوس خودکار فیلد موبایل هنگام ساخت مشتری از POS */
  focusMobileOnMount?: boolean;
  /**
   * فوکوس خودکار روی اولین فیلد خالیِ قابل‌ویرایش (حالت ویرایش از فرم مشاهده).
   * فقط بعد از mount اعمال می‌شود تا مقدارهای اولیه ست شده باشند.
   */
  focusFirstEmptyOnMount?: boolean;
  /** کلید عنوان در حالت ویرایش — پیش‌فرض «ویرایش اطلاعات مشتری» (POS) */
  editTitleKey?: string;
  /** (deprecated) قبلاً ایمیل/رمز را اختیاری می‌کرد؛ حالا در همه حالت‌ها اختیاری‌اند - برای سازگاری POS حفظ شده */
  optionalCredentials?: boolean;
}

type UserCreateFieldKey =
  | "name"
  | "mobile"
  | "national_code"
  | "secondary_phone"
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
type UserCreateDraft = {
  name: string;
  email: string;
  nationalCode: string;
  mobile: string;
  role: string;
  shopName: string;
  location: ProvinceCityValue;
  postalCode: string;
  streetAddress: string;
};

const USER_CREATE_DRAFT_KEY = "admin-user-create-draft-v1";

function readUserCreateDraft(): UserCreateDraft | null {
  try {
    const raw = window.sessionStorage.getItem(USER_CREATE_DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as Partial<UserCreateDraft>;
    if (typeof draft.name !== "string" || typeof draft.mobile !== "string") {
      return null;
    }
    return {
      name: draft.name,
      email: typeof draft.email === "string" ? draft.email : "",
      nationalCode: typeof draft.nationalCode === "string" ? draft.nationalCode : "",
      mobile: draft.mobile,
      role: typeof draft.role === "string" ? draft.role : "user",
      shopName: typeof draft.shopName === "string" ? draft.shopName : "",
      location: draft.location ?? {
        provinceId: null,
        provinceName: "",
        cityName: "",
        cityId: null,
      },
      postalCode: typeof draft.postalCode === "string" ? draft.postalCode : "",
      streetAddress: typeof draft.streetAddress === "string" ? draft.streetAddress : "",
    };
  } catch {
    return null;
  }
}

function mapFieldErrors(errors: Record<string, string[]>): UserCreateFieldErrors {
  const fields: Record<string, UserCreateFieldKey> = {
    name: "name", mobile: "mobile", phone: "mobile", email: "email",
    national_code: "national_code", secondary_phone: "secondary_phone",
    password: "password",
    password_confirmation: "password_confirmation",
    shop_name: "shop_name", province: "province",
    city: "city", postal_code: "postal_code",
    street_address: "address", address: "address",
    // بک‌اند خطای ارجاع به جدول را با نام ستون برمی‌گرداند
    province_id: "province", city_id: "city",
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

/**
 * ردیف اول فرم ایجاد کاربر — نام/موبایل/کد ملی/نقش
 *
 * در ویرایش، چهار فیلد یک‌ردیف‌اند: نام ۳ · موبایل ۲ · کد ملی ۲ · نقش ۲؛
 * بعد از آن ایمیل هم ۳ (ردیف دوم). عرض‌ها با fr داده شده‌اند تا نسبت‌ها با
 * عرض پنل هم‌مقیاس بمانند. `grid-cols-4` بدون نسبت، هر چهار فیلد را هم‌عرض
 * می‌کرد و موبایل/کد ملی بیش از نیاز پهن می‌شدند.
 */
const USER_CREATE_ROW_IDENTITY_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-2 sm:grid-cols-4";
/**
 * نام ۳ · موبایل ۲ · کد ملی ۲ · نقش ۲ · ایمیل ۳ (جمعاً ۱۲fr) — فقط حالت ویرایش.
 * در عرض‌های کوچک دو ستونه می‌شود تا فیلدها له نشوند.
 */
const USER_CREATE_ROW_IDENTITY_EDIT_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[3fr_2fr_2fr_2fr_3fr]";
/** ردیف دوم فرم ایجاد کاربر — ایمیل/رمز/تکرار رمز */
const USER_CREATE_ROW_CREDENTIALS_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-3";
/** ردیف دکمه‌های آپلود مدارک — یک ردیف؛ تعداد ستون‌ها inline style بر اساس تعداد دکمه */
const USER_CREATE_DOC_BUTTONS_CLASS = "grid shrink-0 items-stretch gap-2";
const addressFieldClass = ADMIN_USER_CREATE_USER_ADDRESS_CLASS;

export function AdminUserCreatePanel({
  ...props
}: AdminUserCreatePanelProps) {
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  return (
    <AdminUserCreatePanelForm
      key={isHydrated ? "hydrated" : "server"}
      {...props}
      restoreDraft={isHydrated}
    />
  );
}

function AdminUserCreatePanelForm({
  onBack,
  onCreated,
  initialValues,
  editUser,
  submitLabel,
  focusMobileOnMount,
  focusFirstEmptyOnMount,
  editTitleKey = "admin.editUserTitle",
  restoreDraft,
}: AdminUserCreatePanelProps & { restoreDraft: boolean }) {
  const { t, dir: localeDir, locale } = useLocale();
  const create = useCreateAdminUser();
  const createWithDocs = useCreateAdminUserWithDocuments();
  const update = useUpdateAdminUser();
  const isEditing = Boolean(editUser);
  const canPersistDraft = restoreDraft && !isEditing && !initialValues;

  const [draft] = useState(() =>
    canPersistDraft && typeof window !== "undefined" ? readUserCreateDraft() : null
  );
  const [name, setName] = useState(editUser?.name ?? draft?.name ?? initialValues?.name ?? "");
  const [email, setEmail] = useState(editUser?.email ?? draft?.email ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [nationalCode, setNationalCode] = useState(editUser?.national_code ?? draft?.nationalCode ?? "");
  const [mobile, setMobile] = useState(editUser?.mobile ?? draft?.mobile ?? initialValues?.mobile ?? "");
  /** شماره تماس دوم (تلفن ثابت / اضطراری) — اختیاری؛ فقط در ویرایش اطلاعات مشتری */
  const [secondaryPhone, setSecondaryPhone] = useState(editUser?.secondary_phone ?? "");
  // نقش در هر دو حالت از همین فرم ذخیره می‌شود (بک‌اند: users/{id} با کلید role)
  const [role, setRole] = useState<string>(editUser?.role ?? draft?.role ?? "user");
  const [showPassword, setShowPassword] = useState(false);
  const [shopName, setShopName] = useState(draft?.shopName ?? "");
  const { data: systemRoles } = useAdminRoles();
  const [location, setLocation] = useState<ProvinceCityValue>(() => ({
    provinceId: editUser?.province_id ?? draft?.location.provinceId ?? null,
    provinceName: editUser?.province ?? draft?.location.provinceName ?? "",
    cityName: editUser?.city ?? draft?.location.cityName ?? "",
    cityId: editUser?.city_id ?? draft?.location.cityId ?? null,
  }));
  const [postalCode, setPostalCode] = useState(editUser?.postal_code ?? draft?.postalCode ?? "");
  const [streetAddress, setStreetAddress] = useState(editUser?.street_address ?? draft?.streetAddress ?? "");
  const [fieldErrors, setFieldErrors] = useState<UserCreateFieldErrors>({});

  // نقش‌های سیستمی — همه به‌جز مدیر ارشد (کاربر عادی نقش پیش‌فرض است)
  const roleOptions = useMemo(() => {
    const roles = (systemRoles ?? [])
      .filter((r) => r.name !== "super_admin")
      .map((r) => ({ id: r.name, name: r.label || adminUserRoleLabel(r.name, t) }));
    // «مشتری» فقط نام نمایشی نقش user است — دوباره تزریق نمی‌شود
    if (!roles.some((r) => r.id === "user")) {
      roles.unshift({ id: "user", name: adminUserRoleLabel("user", t) });
    }
    return roles;
  }, [systemRoles, t]);

  /** نقش‌های همکاری که رکورد تامین‌کننده می‌سازند — فروشنده/تامین‌کننده */
  const isPartnerRole = !isEditing && (role === "seller" || role === "supplier");
  /** نقش پیک/راننده — مدارک وسیله نقلیه/گواهینامه */
  const isCourierRole =
    !isEditing &&
    isAdminCourierRole(
      role,
      roleOptions.find((o) => o.id === role)?.name ?? ""
    );
  /** مدارک انتخاب‌شده به تفکیک نوع */
  const [documents, setDocuments] = useState<Record<string, File>>({});

  useEffect(() => {
    if (!canPersistDraft) return;
    const hasDraftContent = Boolean(
      name || email || nationalCode || mobile || shopName || postalCode || streetAddress ||
      location.provinceName || location.cityName || role !== "user"
    );
    if (!hasDraftContent) {
      try {
        window.sessionStorage.removeItem(USER_CREATE_DRAFT_KEY);
      } catch {
        // فرم خالی باقی می‌ماند حتی اگر storage در دسترس نباشد.
      }
      return;
    }
    const savedDraft: UserCreateDraft = {
      name, email, nationalCode, mobile, role, shopName, location, postalCode, streetAddress,
    };
    try {
      window.sessionStorage.setItem(USER_CREATE_DRAFT_KEY, JSON.stringify(savedDraft));
    } catch {
      // در صورت در دسترس نبودن storage، فرم همچنان در همین mount کار می‌کند.
    }
  }, [canPersistDraft, email, location, mobile, name, nationalCode, postalCode, role, shopName, streetAddress]);

  const formRef = useRef<HTMLFormElement>(null);

  /**
   * فرم ویرایش از دکمهٔ «ویرایش» فرم مشاهده باز می‌شود؛ فوکوس باید روی اولین
   * فیلد خالی برود تا کاربر مستقیم شروع به تایپ کند. بعد از اولین paint اجرا
   * می‌شود تا مقدارهای اولیه و لیست استان/شهر ست شده باشند.
   */
  useEffect(() => {
    if (!focusFirstEmptyOnMount) return;
    const raf = requestAnimationFrame(() => {
      // اگر همهٔ فیلدها پر بودند، فوکوس روی نام و نام خانوادگی می‌نشیند
      focusFirstEmptyFormField(formRef.current, '[data-field="name"]');
    });
    return () => cancelAnimationFrame(raf);
  }, [focusFirstEmptyOnMount]);

  const docInputRefs = {
    national_card: useRef<HTMLInputElement>(null),
    birth_certificate: useRef<HTMLInputElement>(null),
    business_license: useRef<HTMLInputElement>(null),
    vehicle_card: useRef<HTMLInputElement>(null),
    driving_license: useRef<HTMLInputElement>(null),
  };

  /** نقش‌های دیگر (غیر همکاری/پیک) — مدارک شناسایی اختیاری */
  const showIdentityDocs = !isEditing && !isPartnerRole && !isCourierRole && role !== "user";

  /** دکمه‌های آپلود مدارک بر اساس نقش — همه در یک ردیف با عرض مساوی */
  const docButtons = useMemo(() => {
    if (isPartnerRole) {
      return [
        { type: "business_license", ref: "business_license" as const, label: t("admin.uploadBusinessLicense"), shortLabel: t("admin.uploadBusinessLicenseShort") },
        { type: "national_card_front", ref: "national_card" as const, label: t("admin.uploadNationalCard"), shortLabel: t("admin.uploadNationalCardShort") },
        { type: "birth_certificate", ref: "birth_certificate" as const, label: t("admin.uploadBirthCertificate"), shortLabel: t("admin.uploadBirthCertificateShort") },
      ];
    }
    if (isCourierRole) {
      return [
        { type: "birth_certificate", ref: "birth_certificate" as const, label: t("admin.uploadBirthCertificate"), shortLabel: t("admin.uploadBirthCertificateShort") },
        { type: "national_card_front", ref: "national_card" as const, label: t("admin.uploadNationalCard"), shortLabel: t("admin.uploadNationalCardShort") },
        { type: "driving_license", ref: "driving_license" as const, label: t("admin.uploadDrivingLicense"), shortLabel: t("admin.uploadDrivingLicenseShort") },
        { type: "vehicle_card", ref: "vehicle_card" as const, label: t("admin.uploadVehicleCard"), shortLabel: t("admin.uploadVehicleCardShort") },
      ];
    }
    if (showIdentityDocs) {
      return [
        { type: "birth_certificate", ref: "birth_certificate" as const, label: t("admin.uploadBirthCertificate"), shortLabel: t("admin.uploadBirthCertificateShort") },
        { type: "national_card_front", ref: "national_card" as const, label: t("admin.uploadNationalCard"), shortLabel: t("admin.uploadNationalCardShort") },
      ];
    }
    return [];
  }, [isPartnerRole, isCourierRole, showIdentityDocs, t]);

  /** ورودی‌های فایل مخفی برای هر نوع مدرک — خارج از رندر شرطی تا ref همیشه مونت باشد */
  const docFileInputs = (
    <>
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
    </>
  );

  function setDocument(type: string, file: File | null) {
    setDocuments((prev) => {
      const next = { ...prev };
      if (file) next[type] = file;
      else delete next[type];
      return next;
    });
  }

  function clearForm() {
    const emptyLocation = { provinceId: null, provinceName: "", cityName: "", cityId: null };
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setNationalCode("");
    setMobile("");
    setSecondaryPhone("");
    setRole("user");
    setShowPassword(false);
    setShopName("");
    setLocation(emptyLocation);
    setPostalCode("");
    setStreetAddress("");
    setFieldErrors({});
    setDocuments({});
    try {
      window.sessionStorage.removeItem(USER_CREATE_DRAFT_KEY);
    } catch {
      // پاک‌کردن state محلی حتی اگر storage در دسترس نباشد.
    }
    Object.values(docInputRefs).forEach((input) => {
      if (input.current) input.current.value = "";
    });
  }

  const postalCodeField = (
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
  );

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
    } else if (!/^09\d{9}$/.test(mobile.trim())) {
      errors.mobile = t("admin.posIranianMobileInvalid");
    }
    // شماره تماس دوم اختیاری — اگر وارد شد باید شماره معتبر باشد (ثابت با کد شهر یا موبایل)
    if (secondaryPhone.trim() && !/^0\d{7,10}$/.test(secondaryPhone.trim())) {
      errors.secondary_phone = t("admin.validation.secondaryPhoneInvalid");
    }
    // کد ملی اختیاری — اگر وارد شد باید ۱۰ رقم معتبر باشد
    if (nationalCode.trim() && !/^[0-9]{10}$/.test(nationalCode.trim())) {
      errors.national_code = t("admin.validation.nationalIdInvalid");
    }
    if (postalCode.trim() && !/^\d{10}$/.test(postalCode.trim())) {
      errors.postal_code = t("admin.validation.postalCodeInvalid");
    }
    // آدرس نیمه‌کاره ذخیره نمی‌شود — همان قاعدهٔ بک‌اند: با انتخاب استان یا شهر،
    // شهر/کد پستی/نشانی هر سه الزامی می‌شوند. بدون این بررسی، کاربر یک دور
    // رفت‌وبرگشت کامل خطا می‌گرفت (اول «آدرس دقیق پستی»، بعد «شهر را انتخاب کنید»).
    const hasLocation = Boolean(location.provinceId || location.cityId);
    if (hasLocation) {
      if (!location.provinceId) {
        errors.province = t("checkout.validation.provinceRequired");
      }
      // شهر تایپ‌شدهٔ خارج از فهرست شناسه ندارد و بک‌اند آن را نمی‌پذیرد
      if (!location.cityId) {
        errors.city = location.cityName.trim()
          ? t("admin.validation.citySelectFromList")
          : t("admin.validation.cityRequired");
      }
      if (!postalCode.trim()) {
        errors.postal_code = t("checkout.validation.postalCodeRequired");
      }
      if (!streetAddress.trim()) {
        errors.address = t("admin.validation.addressRequired");
      }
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
      // شماره تماس دوم — فقط در ویرایش؛ خالی یعنی حذف مقدار قبلی
      secondary_phone: isEditing ? secondaryPhone.trim() || null : undefined,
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
      try {
        window.sessionStorage.removeItem(USER_CREATE_DRAFT_KEY);
      } catch {
        // موفقیت ثبت کاربر به در دسترس بودن storage وابسته نیست.
      }
      toast.success(
        editUser
          ? t("admin.userUpdateSuccess")
          : isPartnerRole
            ? t("admin.partnerCreateSuccess")
            : t("admin.userCreateSuccess")
      );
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
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      className={ADMIN_USER_FORM_FILL_CLASS}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {isEditing ? t(editTitleKey) : t("admin.createUserTitle")}
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          {canPersistDraft && (
            <button
              type="button"
              onClick={clearForm}
              className={ADMIN_USER_SECONDARY_ACTION_CLASS}
            >
              {t("admin.clearUserCreateForm")}
            </button>
          )}
          <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          <div className={ADMIN_USER_CREATE_USER_BODY_CLASS}>
            <div
              className={
                isEditing
                  ? USER_CREATE_ROW_IDENTITY_EDIT_CLASS
                  : USER_CREATE_ROW_IDENTITY_CLASS
              }
            >
              <Input
                label={t("checkout.fullName")}
                value={name}
                requiredMark
                error={fieldErrors.name}
                inlineError
                onErrorDismiss={() => clearFieldError("name")}
                onChange={(e) => setName(e.target.value)}
                data-field="name"
              />
              <Input
                label={t("admin.mobile")}
                value={phoneDisplayValue(mobile, locale)}
                autoFocus={focusMobileOnMount && !isEditing}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="tel"
                contentCenter={locale === "fa"}
                inputClassName={locale === "fa" ? "text-center" : ""}
                requiredMark
                error={fieldErrors.mobile}
                inlineError
                onErrorDismiss={() => clearFieldError("mobile")}
                onChange={(e) => {
                  // نمایش ۴-۳-۴ مثل فرم فروش حضوری؛ state فقط ارقام خالص را
                  // نگه می‌دارد و caret دستی برمی‌گردد (وگرنه وسط تایپ می‌پرد).
                  const { digits } = applyGroupedPhoneDisplay(e.currentTarget, locale);
                  setMobile(digits.slice(0, 11));
                }}
              />
              <Input
                label={t("admin.nationalId")}
                value={ensureDigitsForLocale(nationalCode, locale)}
                dir="ltr"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={10}
                autoComplete="off"
                error={fieldErrors.national_code}
                inlineError
                onErrorDismiss={() => clearFieldError("national_code")}
                onChange={(e) =>
                  setNationalCode(
                    digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 10)
                  )
                }
                className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
              />
              {/* نقش — لیست پایین‌افتادنی در هر دو حالت (ایجاد و ویرایش)؛
                  در ویرایش هم نقش‌های تعریف‌شده انتخاب‌شدنی است و با ذخیره
                  به بک‌اند می‌رود. رکورد مدیر ارشد قابل ویرایش نیست. */}
              <SearchableSelect
                label={t("admin.role")}
                options={roleOptions}
                value={roleOptions.find((o) => o.id === role)?.name ?? adminUserRoleLabel(role, t)}
                selectedId={role}
                onChange={(_n, id) => {
                  const nextRole = typeof id === "string" ? id : "user";
                  setRole(nextRole);
                  setDocuments({});
                  if (fieldErrors.shop_name) clearFieldError("shop_name");
                }}
                required={!isEditing}
                disabled={isEditing && role === "super_admin"}
              />
              {isEditing && emailField}
            </div>

            {!isEditing && (
              <div
                className={`${
                  USER_CREATE_ROW_CREDENTIALS_CLASS
                } ${isPartnerRole ? "admin-user-partner-row" : ""}`}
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
                  type={showPassword ? "text" : "password"}
                  trailingSlotPosition="right"
                  trailingSlot={
                    <button
                      type="button"
                      aria-label={showPassword ? t("common.hide") : t("common.show")}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowPassword((v) => !v)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                    >
                      <Icon name={showPassword ? "eye" : "eye-slash"} className="h-4 w-4" />
                    </button>
                  }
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
                  type={showPassword ? "text" : "password"}
                  trailingSlotPosition="right"
                  trailingSlot={
                    <button
                      type="button"
                      aria-label={showPassword ? t("common.hide") : t("common.show")}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => setShowPassword((v) => !v)}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                    >
                      <Icon name={showPassword ? "eye" : "eye-slash"} className="h-4 w-4" />
                    </button>
                  }
                  autoComplete="new-password"
                  error={fieldErrors.password_confirmation}
                  inlineError
                  onErrorDismiss={() => clearFieldError("password_confirmation")}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={ADMIN_USER_CREATE_FIELD_BORDER_CLASS}
                />
              </div>
            )}

            <ProvinceCityFields
              value={location}
              onChange={(next) => {
                setLocation(next);
                // انتخاب/تغییر استان یا شهر، خطای همان فیلدها را پاک می‌کند
                if (next.provinceId) clearFieldError("province");
                if (next.cityId) clearFieldError("city");
              }}
              className={`admin-user-location-row shrink-0 gap-2${
                isEditing ? " admin-user-location-row--with-phone" : ""
              }`}
              trailingFieldClassName={
                isEditing ? "" : "admin-user-location-trailing"
              }
              rowBreakpoint="sm"
              provinceError={fieldErrors.province}
              cityError={fieldErrors.city}
              inlineErrors
              // فرم ویرایش کاربر شناسهٔ شهر می‌فرستد (city_id) — شهر باید از
              // فهرست انتخاب شود، نه تایپ آزاد.
              cityAllowCustom={!isEditing}
              onProvinceErrorDismiss={() => clearFieldError("province")}
              onCityErrorDismiss={() => clearFieldError("city")}
              requiredStars={false}
              trailingField={
                isEditing ? (
                  /* ردیف دوم فرم ویرایش مشتری — کد پستی و شماره تماس دوم،
                     هرکدام یک خانهٔ جدا تا هم‌عرض استان/شهر بمانند */
                  <>
                    {postalCodeField}
                    <Input
                      label={t("admin.secondaryPhone")}
                      value={phoneDisplayValue(secondaryPhone, locale)}
                      dir="ltr"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="tel"
                      contentCenter={locale === "fa"}
                      inputClassName={locale === "fa" ? "text-center" : ""}
                      error={fieldErrors.secondary_phone}
                      inlineError
                      onErrorDismiss={() => clearFieldError("secondary_phone")}
                      onChange={(e) => {
                        // مثل موبایل: وسط‌چین، گروه‌بندی ۴-۳-۴ و caret ثابت
                        const { digits } = applyGroupedPhoneDisplay(e.currentTarget, locale);
                        setSecondaryPhone(digits.slice(0, 11));
                      }}
                    />
                  </>
                ) : (
                  postalCodeField
                )
              }
            />

            {/* آدرس ارتفاع ثابت دارد؛ wrapper هم shrink-0 است تا فضای باقی‌ماندهٔ
                پنل را نبلعد و دکمه‌های مدارک و ثبت در همهٔ نقش‌ها کامل دیده شوند */}
            <div className="flex shrink-0 flex-col gap-1">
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
                className={`${addressFieldClass} ${
                  addressInvalid
                    ? `border-red-500 placeholder:text-red-500 dark:placeholder:text-red-400 ${inlineErrorInputClass(localeDir)}`
                    : ""
                }`}
              />
            </div>

            {/* دکمه‌های آپلود مدارک — بعد از آدرس، قبل از دکمه ثبت؛ عرض مساوی بین دکمه‌ها */}
            {!isEditing && docButtons.length > 0 && (
              <div
                className={USER_CREATE_DOC_BUTTONS_CLASS}
                style={{ gridTemplateColumns: `repeat(${docButtons.length}, minmax(0, 1fr))` }}
              >
                {docButtons.map((btn) => (
                  <button
                    key={btn.type}
                    type="button"
                    onClick={() => docInputRefs[btn.ref].current?.click()}
                    className={docButtonClass(Boolean(documents[btn.type]))}
                  >
                    {/* موبایل: برچسب کوتاه تا دکمه‌های مدارک کوتاه‌تر بمانند */}
                    {documents[btn.type] ? (
                      <>
                        <span className="max-lg:hidden">
                          {t("admin.documentSelected", { name: documents[btn.type]!.name })}
                        </span>
                        <span className="hidden max-lg:inline">
                          {t("admin.documentSelectedShort")}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="max-lg:hidden">{btn.label}</span>
                        <span className="hidden max-lg:inline">{btn.shortLabel}</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            )}
            {docFileInputs}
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
