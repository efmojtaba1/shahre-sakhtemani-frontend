"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "react-toastify";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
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
  useUpdateAdminUserWithDocuments,
  type CreateAdminUserBody,
  type AdminUserProfile,
  type CreatedAdminUser,
} from "@/hooks/queries/use-admin-users";
import { adminUserRoleLabel } from "@/lib/admin-user-display";
import { adminUserDocumentSlots } from "@/lib/admin-user-document-slots";
import { digitsOnly } from "@/lib/digits-only";
import { IRAN_BANK_NAMES } from "@/lib/iran-banks";
import { isValidIranNationalCode } from "@/lib/auth/validation";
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
import { isValidIranMobile, normalizeIranMobile } from "@/lib/auth/validation";

interface AdminUserCreatePanelProps {
  onBack: () => void;
  /** کاربر تازه‌ای که ثبت شد (در حالت POS برای ادامه فاکتور استفاده می‌شود) */
  onCreated: (user?: CreatedAdminUser) => void;
  /** مقادیر اولیه از فرم فراخوان (مثلاً POS: نام/موبایل خریدار) */
  initialValues?: { name?: string; mobile?: string; nationalCode?: string };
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
  /**
   * قفل کردن نقش (فرم فروش حضوری): نقش فقط نمایش داده میشود، نه انتخابپذیر
   * است و نه در payload ارسال میشود — اپراتور POS نمیتواند مشتری را ارتقا دهد.
   */
  lockRole?: boolean;
}

type UserCreateFieldKey =
  | "name"
  | "mobile"
  | "national_code"
  | "secondary_phone"
  | "email"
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
  secondaryPhone?: string;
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
      secondaryPhone: typeof draft.secondaryPhone === "string" ? draft.secondaryPhone : "",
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
 * ردیف اول نقش‌های بدون نام فروشگاه (مدیر، کاربر عادی، پیک) — در **ایجاد و
 * ویرایش** یکسان: نام ۳ · موبایل ۲ · کد ملی ۲ · نقش ۲ · ایمیل ۳ (جمعاً ۱۲fr).
 * عرض‌ها با fr داده شده‌اند تا نسبت‌ها با عرض پنل هم‌مقیاس بمانند؛
 * `grid-cols-4` بدون نسبت هر چهار فیلد را هم‌عرض می‌کرد و موبایل/کد ملی
 * بیش از نیاز پهن می‌شدند. در عرض‌های کوچک دو ستونه می‌شود تا فیلدها له نشوند.
 */
const USER_CREATE_ROW_IDENTITY_COMPACT_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[3fr_2fr_2fr_2fr_3fr]";
/** ردیف دکمه‌های آپلود مدارک — یک ردیف؛ تعداد ستون‌ها inline style بر اساس تعداد دکمه */
const USER_CREATE_DOC_BUTTONS_CLASS = "grid shrink-0 items-stretch gap-2";
const addressFieldClass = ADMIN_USER_CREATE_USER_ADDRESS_CLASS;

/** ردیف اطلاعات بانکی — هم‌چیدمان با ردیف بانک فرم طرف حساب/همکار */
const USER_CREATE_ROW_BANK_CLASS =
  "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_4fr_4fr]";

/** گزینه‌های لیست بانک — شناسه و نام یکسان */
const BANK_OPTIONS = IRAN_BANK_NAMES.map((name) => ({ id: name, name }));

/** شماره کارت ۱۶ رقمی: ۴ رقم ۴ رقم با « - » */
function formatCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 - ");
}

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
  lockRole = false,
}: AdminUserCreatePanelProps & { restoreDraft: boolean }) {
  const { t, dir: localeDir, locale } = useLocale();
  const create = useCreateAdminUser();
  const createWithDocs = useCreateAdminUserWithDocuments();
  const update = useUpdateAdminUser();
  const updateWithDocs = useUpdateAdminUserWithDocuments();
  const isEditing = Boolean(editUser);
  const canPersistDraft = restoreDraft && !isEditing && !initialValues;

  const [draft] = useState(() =>
    canPersistDraft && typeof window !== "undefined" ? readUserCreateDraft() : null
  );
  const [name, setName] = useState(editUser?.name ?? draft?.name ?? initialValues?.name ?? "");
  const [email, setEmail] = useState(editUser?.email ?? draft?.email ?? "");
  const [nationalCode, setNationalCode] = useState(
    editUser?.national_code ?? draft?.nationalCode ?? initialValues?.nationalCode ?? ""
  );
  const [mobile, setMobile] = useState(editUser?.mobile ?? draft?.mobile ?? initialValues?.mobile ?? "");
  /**
   * شماره تماس اضطراری — اختیاری.
   * در فرم ویرایش اطلاعات مشتری و در فرم ایجاد نقش‌های همکاری (کنار نام
   * فروشگاه و ایمیل) نمایش داده می‌شود.
   */
  const [secondaryPhone, setSecondaryPhone] = useState(
    editUser?.secondary_phone ?? draft?.secondaryPhone ?? ""
  );
  // نقش در هر دو حالت از همین فرم ذخیره می‌شود (بک‌اند: users/{id} با کلید role)
  const [role, setRole] = useState<string>(editUser?.role ?? draft?.role ?? "user");
  const [shopName, setShopName] = useState(editUser?.shop_name ?? draft?.shopName ?? "");
  const { data: systemRoles } = useAdminRoles();
  const [location, setLocation] = useState<ProvinceCityValue>(() => ({
    provinceId: editUser?.province_id ?? draft?.location.provinceId ?? null,
    provinceName: editUser?.province ?? draft?.location.provinceName ?? "",
    cityName: editUser?.city ?? draft?.location.cityName ?? "",
    cityId: editUser?.city_id ?? draft?.location.cityId ?? null,
  }));
  const [postalCode, setPostalCode] = useState(editUser?.postal_code ?? draft?.postalCode ?? "");
  const [streetAddress, setStreetAddress] = useState(editUser?.street_address ?? draft?.streetAddress ?? "");
  // اطلاعات بانکی — در ویرایش از رکورد کاربر پیش‌پر می‌شود (شبا بدون IR در state)
  const [bankName, setBankName] = useState(editUser?.bank_details?.bank_name ?? "");
  const [bankAccountName, setBankAccountName] = useState(
    editUser?.bank_details?.bank_account_name ?? ""
  );
  const [bankCard, setBankCard] = useState(
    (editUser?.bank_details?.card_number ?? "").replace(/\D/g, "").slice(0, 16)
  );
  const [bankIban, setBankIban] = useState(
    (editUser?.bank_details?.iban ?? "")
      .toUpperCase()
      .replace(/^IR/, "")
      .replace(/\D/g, "")
      .slice(0, 24)
  );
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

  /**
   * نقش‌های همکاری که رکورد تامین‌کننده می‌سازند و فیلد «نام فروشگاه» دارند —
   * فروشنده/تامین‌کننده. در ویرایش هم همین نقش‌ها چیدمان دو-ردیفی می‌گیرند.
   */
  const isPartnerRole = role === "seller" || role === "supplier";
  /** نقش «کاربر عادی» — فقط برای این نقش چیدمان قبلی می‌ماند */
  const isPlainUserRole = role === "user" || role === "customer";
  /** مدارک انتخاب‌شده به تفکیک نوع */
  const [documents, setDocuments] = useState<Record<string, File>>({});

  useEffect(() => {
    if (!canPersistDraft) return;
    const hasDraftContent = Boolean(
      name || email || nationalCode || mobile || secondaryPhone || shopName ||
      postalCode || streetAddress ||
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
      name, email, nationalCode, mobile, secondaryPhone, role, shopName,
      location, postalCode, streetAddress,
    };
    try {
      window.sessionStorage.setItem(USER_CREATE_DRAFT_KEY, JSON.stringify(savedDraft));
    } catch {
      // در صورت در دسترس نبودن storage، فرم همچنان در همین mount کار می‌کند.
    }
  }, [canPersistDraft, email, location, mobile, name, nationalCode, postalCode, role, secondaryPhone, shopName, streetAddress]);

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

  /**
   * دکمه‌های آپلود مدارک — از منبع مشترک با فرم مشاهده
   * (`adminUserDocumentSlots`) تا هر دو فرم همیشه همان مجموعهٔ مدارک را
   * نشان دهند. فهرست برای نقش ثابت است، پس بدون useMemo هم پایداری دارد.
   */
  /**
   * دکمههای آپلود مدارک در ایجاد همیشه و در ویرایش در دو حالت ظاهر میشوند:
   *   ۱) نقش تازه انتخاب شده و نقش جدید نیاز به مدرک دارد — بلافاصله، قبل از ذخیره؛
   *   ۲) نقش فعلی کاربر نیاز به مدرک دارد ولی برخی مدارکش آپلود نشدهاند.
   */
  const currentDocumentSlots = adminUserDocumentSlots(
    role,
    t,
    roleOptions.find((o) => o.id === role)?.name ?? ""
  );
  // نقش انتخابی مرجع است — مقدار editUser.role گاهی نام نمایشی/متفاوت است
  // (مثلاً «customer» در لیست نقشها در برابر «user» در رکورد کاربر)، بههمین
  // دلیل مقایسه با آن قابل اعتماد نیست. هر نقشی که نیاز به مدرک دارد دکمههای
  // آپلودش را نشان میدهد — هم هنگام ایجاد و هم هنگام ویرایش.
  /**
   * مدیر ارشد همان صاحب فروشگاه/وبسایت است: نقشش فقط نمایشی است (بدون
   * چورون) و مدارک هویتی (کارت ملی/شناسنامه) از او خواسته نمیشود.
   */
  const isSuperAdminRole = role === "super_admin";
  const showDocumentUploads =
    !isSuperAdminRole && currentDocumentSlots.length > 0;
  const docButtons = !showDocumentUploads
    ? []
    : currentDocumentSlots.map((slot) => ({
        ...slot,
        // ref فقط برای انواعی که ورودی فایل دارند (همهٔ انواع فهرست)
        ref: slot.type === "national_card_front" ? ("national_card" as const) : (slot.type as keyof typeof docInputRefs),
      }));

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
    setNationalCode("");
    setMobile("");
    setSecondaryPhone("");
    setRole("user");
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

  /** تغییر استان/شهر در همهٔ ردیف‌ها یکسان است */
  const onLocationChange = (next: ProvinceCityValue) => {
    setLocation(next);
    // انتخاب/تغییر استان یا شهر، خطای همان فیلدها را پاک می‌کند
    if (next.provinceId) clearFieldError("province");
    if (next.cityId) clearFieldError("city");
  };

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

  /** شماره تماس اضطراری — برای همهٔ نقش‌ها، در ایجاد و ویرایش */
  const secondaryPhoneField = (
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
  );

  /** نام فروشگاه — فقط نقش‌های همکاری (فروشنده/تامین‌کننده) */
  const shopNameField = (requiredStar: boolean) => (
    <Input
      label={t("admin.shopName")}
      value={shopName}
      requiredMark={requiredStar}
      error={fieldErrors.shop_name}
      inlineError
      onErrorDismiss={() => clearFieldError("shop_name")}
      onChange={(e) => setShopName(e.target.value)}
    />
  );

  const emailField = (
    <Input
      data-field="email"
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
    // شمارهٔ موبایلِ نامعتبر پیام تست (Toast) می‌گیرد، نه متن زیر فیلد: متن قبلی
    // («باید با ۰۹ شروع شود و ۱۱ رقم باشد») برای شمارهٔ ۱۱ رقمیِ ردشده (مثل
    // ارقام تکراری) گمراه‌کننده بود. ثبت با این حال متوقف می‌ماند.
    let mobileInvalid = false;
    if (!name.trim()) {
      errors.name = t("checkout.validation.fullNameRequired");
    }
    if (!mobile.trim()) {
      errors.mobile = t("checkout.validation.mobileRequired");
    } else if (!isValidIranMobile(mobile)) {
      toast.error(t("admin.validation.mobileInvalid"));
      mobileInvalid = true;
    }
    // شماره تماس دوم اختیاری — اگر وارد شد باید شماره معتبر باشد (ثابت با کد شهر یا موبایل)
    if (secondaryPhone.trim() && !/^0\d{7,10}$/.test(secondaryPhone.trim())) {
      errors.secondary_phone = t("admin.validation.secondaryPhoneInvalid");
    }
    // کد ملی اختیاری — اگر وارد شد باید ۱۰ رقم و رقم کنترلی‌اش درست باشد.
    // قبلاً فقط طول/رقم بودن سنجیده می‌شد؛ کد ۱۰ رقمی با رقم کنترلی غلط از
    // فرم رد می‌شد و خطایش را تازه بعد از پاسخ ۴۲۲ سرور می‌دید.
    if (nationalCode.trim() && !isValidIranNationalCode(nationalCode.trim())) {
      // خطای کد ملی نامعتبر مانند سایر خطاهای مربوط به هویت، بهصورت تست
      // (Toast) نمایش داده میشود — نه متن زیر فیلد.
      toast.error(t("admin.validation.nationalIdInvalid"));
      delete errors.national_code;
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
    // نام فروشگاه فقط در ایجاد اجباری است؛ در ویرایشِ کاربر همکاری که از قبل
    // رکورد دارد ممکن است خالی باشد و نباید ذخیرهٔ بقیهٔ فیلدها را ببندد.
    if (!isEditing && isPartnerRole && !shopName.trim()) {
      errors.shop_name = t("admin.validation.shopNameRequired");
    }
    if (mobileInvalid || Object.keys(errors).length > 0) {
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
      national_code: isEditing ? nationalCode.trim() || null : nationalCode.trim() || undefined,
      mobile: normalizeIranMobile(mobile),
      // شماره تماس دوم — برای همهٔ نقش‌ها (ایجاد و ویرایش) ارسال می‌شود؛
      // در ویرایش خالی یعنی حذف مقدار قبلی، در ایجاد خالی یعنی ثبت نشود.
      secondary_phone: isEditing
        ? secondaryPhone.trim() || null
        : secondaryPhone.trim() || undefined,
      province_id: isEditing ? location.provinceId : undefined,
      city_id: isEditing ? location.cityId : undefined,
      province: location.provinceName.trim() || undefined,
      city: location.cityName.trim() || undefined,
      postal_code: isEditing ? postalCode.trim() || null : postalCode.trim() || undefined,
      street_address: isEditing ? streetAddress.trim() || null : streetAddress.trim() || undefined,
      // در حالت POS نقش اصلاً ارسال نمیشود — بکاند اندپوینت اختصاصی هم
      // نقش را «کاربر عادی» تحمیل میکند (دو لایهٔ دفاعی).
      ...(lockRole ? {} : { role }),
      shop_name: isPartnerRole ? shopName.trim() : undefined,
      // اطلاعات بانکی — در ویرایش خالی یعنی پاک شود
      bank_name: isEditing ? bankName.trim() || null : bankName.trim() || undefined,
      bank_account_name: isEditing
        ? bankAccountName.trim() || null
        : bankAccountName.trim() || undefined,
      bank_card_number: isEditing ? bankCard.trim() || null : bankCard.trim() || undefined,
      bank_iban: bankIban.trim()
        ? `IR${bankIban.trim()}`
        : isEditing
          ? null
          : undefined,
    };

    try {
      const hasDocuments = Object.keys(documents).length > 0;
      const savedUser = editUser
        ? hasDocuments
          ? await updateWithDocs.mutateAsync({ userId: editUser.id, body, documents })
          : await update.mutateAsync({ userId: editUser.id, body })
        : hasDocuments
          ? await createWithDocs.mutateAsync({ body, documents, posCustomer: lockRole })
          : await create.mutateAsync({ body, posCustomer: lockRole });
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
      // خطاهای تکراری موبايل / کد ملی / ايميل: پیام تست (Toast) نمایش داده
      // میشود، سپس فوکوس به فیلد مربوطه میرود تا اصلاحش سريع باشد.
      const mobileDuplicate = Boolean(rawErrors.mobile || rawErrors.phone);
      const nationalRawError = rawErrors.national_code?.[0] ?? "";
      const nationalDuplicate =
        nationalRawError.includes("قبلاً ثبت") ||
        /already (been )?taken/i.test(nationalRawError);
      const emailDuplicate = Boolean(rawErrors.email);
      if (mobileDuplicate || nationalDuplicate || emailDuplicate) {
        const errors: UserCreateFieldErrors = {};
        if (mobileDuplicate) {
          errors.mobile = t("admin.userCreateMobileDuplicate");
        }
        if (nationalDuplicate) {
          errors.national_code = t("admin.validation.nationalIdDuplicate");
        }
        if (emailDuplicate) {
          errors.email = t("admin.userCreateEmailDuplicateForOther");
        }
        // خطاهای تکراری (موبایل / کد ملی / ایمیل) در ایجاد و ویرایش بهصورت
        // پیام تست (Toast) نمایش داده میشوند — نه متن زیر همان فیلد.
        setFieldErrors({});
        const messages = Object.values(errors).filter(Boolean) as string[];
        if (messages.length > 1) {
          toast.error(
            <div className="flex flex-col gap-1">
              {messages.map((message) => (
                <span key={message}>{message}</span>
              ))}
            </div>
          );
        } else if (messages[0]) {
          toast.error(messages[0]);
        }
        const selector = mobileDuplicate
          ? '[data-field="mobile"]'
          : nationalDuplicate
            ? '[data-field="national_code"]'
            : '[data-field="email"]';
        // بعد از نمایش پیام، فوکوس + انتخاب متن تا آمادهٔ تایپ مجدد باشد
        requestAnimationFrame(() => {
          const target = formRef.current?.querySelector<HTMLInputElement>(selector);
          target?.focus();
          target?.select();
        });
        return;
      }
      const errors = Object.keys(rawErrors).length > 0 ? mapFieldErrors(rawErrors) : {};
      // کد ملی نامعتبر — پیام یکسان با اعتبارسنجی کلاینت؛ پیام خام سرور
      // («کد ملی وارد شده معتبر نیست.») نمایش داده نمیشود.
      if (rawErrors.national_code && Object.keys(rawErrors).length > 0) {
        const nationalInvalid =
          !nationalDuplicate &&
          nationalCode.trim().length > 0 &&
          !isValidIranNationalCode(nationalCode.trim());
        if (nationalInvalid) {
          toast.error(t("admin.validation.nationalIdInvalid"));
          delete errors.national_code;
        }
      }
      if (apiError.status === 422 && Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }
      // اگر تنها خطا، کد ملی نامعتبر بود و در بالا حذفش کردیم، پیام مربوطه
      // قبلاً با Toast نمایش داده شد — نیازی به mapCreateError نیست.
      if (nationalCode.trim() && !isValidIranNationalCode(nationalCode.trim())) {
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

  /** فیلد نقش — در ردیف اول برای مدیر/کاربر عادی و در ردیف بانک برای همکاری */
  const roleField = (
    <>
                  {/* نقش — لیست پایین‌افتادنی در هر دو حالت (ایجاد و ویرایش)؛
                      در ویرایش هم نقش‌های تعریف‌شده انتخاب‌شدنی است و با ذخیره
                      به بک‌اند می‌رود. رکورد مدیر ارشد قابل ویرایش نیست. */}
                  {lockRole || isSuperAdminRole ? (
                    <Input
                      label={t("admin.role")}
                      value={adminUserRoleLabel(isEditing ? editUser?.role ?? role : "user", t)}
                      readOnly
                      disabled={isSuperAdminRole}
                      className={`${ADMIN_USER_CREATE_FIELD_BORDER_CLASS} ${
                        isSuperAdminRole ? "cursor-not-allowed opacity-60" : ""
                      }`}
                    />
                  ) : (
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
                    />
                  )}
    </>
  );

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
        <div
          className={`${ADMIN_USER_CREATE_INNER_CLASS} admin-form-40-body ${
            showDocumentUploads ? "admin-user-create-doc-layout" : ""
          }`}
        >
          <div className={ADMIN_USER_CREATE_USER_BODY_CLASS}>
            <div
              className={
                isPlainUserRole
                  ? USER_CREATE_ROW_IDENTITY_COMPACT_CLASS
                  : isPartnerRole
                    ? "grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[3fr_2fr_2fr_2fr_3fr]"
                    : "grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[4fr_2fr_2fr_2fr_2fr]"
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
              {isPartnerRole && shopNameField(!isEditing)}
              <Input
                data-field="mobile"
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
                data-field="national_code"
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
              {!isPlainUserRole && secondaryPhoneField}
              {!isPartnerRole && roleField}
              {/* ایمیل فقط در ردیف اول کاربر عادی؛ در نقش‌های همکاری ایمیل به
                  ردیف سوم می‌رود و تلفن اضطراری جایش می‌آید */}
              {isPlainUserRole && emailField}
            </div>

            {/* اطلاعات بانکی: برای نقش‌های همکاری اول نقش ۲٫۵fr؛ نام بانک
                ۳٫۵fr (لیست بازشوندهٔ قابل جستجو و تایپ آزاد)، نام صاحب حساب
                ۳fr، شماره کارت ۴fr، شماره شبا ۵fr */}
            <div
              className={
                isPartnerRole
                  ? "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2.5fr_3.5fr_3fr_4fr_5fr]"
                  : USER_CREATE_ROW_BANK_CLASS
              }
            >
              {isPartnerRole && roleField}
              <SearchableSelect
                label="نام بانک"
                placeholder="انتخاب یا تایپ نام بانک"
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
                  setBankCard(digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 16))
                }
              />
              <Input
                label="شماره شبا"
                dir="ltr"
                value={`IR - ${ensureDigitsForLocale(bankIban, locale)}`}
                onChange={(e) =>
                  setBankIban(digitsOnly(normalizeAmountDigits(e.target.value)).slice(0, 24))
                }
              />
            </div>

            {/* نقش‌های غیر از کاربر عادی — ردیف سوم (همکار): استان ۳ · شهر ۳ ·
                کد پستی ۲ · ایمیل ۴ (هم‌اندازهٔ فرم طرف حساب)؛ مدیر: کد پستی
                ۱٫۵fr (هم‌عرض موبایل/کد ملی ردیف اول) و ۰٫۵fr آزادشده نصف‌نصف
                به استان و شهر (۲٫۲۵fr) · ایمیل ۳fr.
                رمز عبور عمداً در این فرم نیست: هویت ورود موبایل + OTP است و
                کاربر خودش از پروفایل رمز می‌گذارد؛ ادمین دانستن رمز کاربر
                سود عملیاتی ندارد و فقط حفرهٔ امنیتی است. */}
            {isPlainUserRole ? (
              <ProvinceCityFields
                value={location}
                onChange={onLocationChange}
                className="admin-user-location-row admin-user-location-row--with-phone shrink-0 gap-2"
                trailingFieldClassName=""
                rowBreakpoint="sm"
                provinceError={fieldErrors.province}
                cityError={fieldErrors.city}
                inlineErrors
                cityAllowCustom={!isEditing}
                onProvinceErrorDismiss={() => clearFieldError("province")}
                onCityErrorDismiss={() => clearFieldError("city")}
                requiredStars={false}
                trailingField={
                  <>
                    {postalCodeField}
                    {secondaryPhoneField}
                  </>
                }
              />
            ) : (
              <div
                className={
                  isPartnerRole
                    ? "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_2fr_4fr]"
                    : "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[2.25fr_2.25fr_1.5fr_3fr]"
                }
              >
                <ProvinceCityFields
                  value={location}
                  onChange={onLocationChange}
                  renderInline
                  provinceError={fieldErrors.province}
                  cityError={fieldErrors.city}
                  inlineErrors
                  cityAllowCustom={!isEditing}
                  onProvinceErrorDismiss={() => clearFieldError("province")}
                  onCityErrorDismiss={() => clearFieldError("city")}
                  requiredStars={false}
                />
                {postalCodeField}
                {emailField}
              </div>
            )}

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

            {docFileInputs}
          </div>

          {/*
            فوتر ثابت فرم ایجاد: دکمه‌های آپلود مدارک و بلافاصله زیرشان دکمهٔ
            ایجاد کاربر.

            قبلاً دکمه‌های مدارک داخل بدنهٔ اسکرول و بعد از آدرس بودند؛ در
            نقش‌هایی که فیلد بیشتری دارند (فروشنده/تامین‌کننده ۳ دکمه، پیک
            ۴ دکمه) با اسکرول از دید خارج می‌شدند و از دکمهٔ ایجاد فاصله
            می‌گرفتند. حالا در همهٔ نقش‌ها چسبیده به پایین پنل و بلافاصله بالای
            دکمهٔ ایجاد هستند و بدنه فقط فیلدها را اسکرول می‌کند.
          */}
          {/*
            وقتی دکمه‌های آپلود مدارک نمایش داده می‌شوند، خط جداکنندهٔ بالای این
            بلوک حذف می‌شود: خودِ دکمه‌ها بلوک مستقلی هستند و خط اضافه فقط
            فرم را شلوغ می‌کند. بدون دکمه‌های مدارک، خط جداکنندهٔ بالای دکمهٔ
            ثبت/ذخیره همان‌جا می‌ماند.
          */}
          <div
            className={`flex shrink-0 flex-col gap-2 pt-2 ${
              showDocumentUploads && docButtons.length > 0
                ? ""
                : `border-t ${ADMIN_USER_DIVIDER_CLASS}`
            }`}
          >
            {showDocumentUploads && docButtons.length > 0 && (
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
            {/*
              جداکننده بین بلوک مدارک و دکمهٔ ایجاد کاربر.
              عمداً یک element جداست، نه `border-t` روی دکمهٔ ثبت — خود دکمه
              حاشیهٔ نارنجی دارد و `border-t` فقط همان حاشیه را پررنگ می‌کرد،
              خط جداکننده دیده نمی‌شد.
            */}
            {showDocumentUploads && docButtons.length > 0 && (
              <div className={`border-t ${ADMIN_USER_DIVIDER_CLASS}`} aria-hidden="true" />
            )}
            <button
              type="submit"
              disabled={create.isPending || createWithDocs.isPending || update.isPending || updateWithDocs.isPending}
              className={ADMIN_USER_CREATE_ACTION_BUTTON_CLASS}
            >
              {create.isPending || createWithDocs.isPending || update.isPending || updateWithDocs.isPending
                ? <AdminLoadingState variant="dots" className="min-h-6" />
                : submitLabel ?? t("admin.addUser")}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
