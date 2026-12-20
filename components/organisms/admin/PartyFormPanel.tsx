"use client";

import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { appToast } from "@/lib/toast";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import {
  applyGroupedPhoneDisplay,
  phoneDisplayValue,
} from "@/lib/phone-input-display";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_CREATE_USER_ADDRESS_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SCROLL_BODY_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import { ProvinceCityFields } from "@/components/molecules/ProvinceCityFields";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { IRAN_BANK_NAMES } from "@/lib/iran-banks";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import { useCreateParty, useUpdateParty } from "@/hooks/queries/use-admin-parties";
import type { AdminParty } from "@/hooks/queries/use-admin-parties";

export interface PartyFormPanelProps {
  /** party = ویرایش، null = ثبت جدید */
  party: AdminParty | null;
  onClose: () => void;
  /** بعد از ذخیره: طرف حساب تازه برای انتخاب در فرم فاکتور */
  onSaved: (party: AdminParty) => void;
  /** نام تایپ‌شده در فرم فاکتور برای پیش‌پر کردن ثبت جدید */
  initialName?: string;
  /** فرم کامل (صفحه طرف حساب ها): تلفن ثابت، استان/شهر و اطلاعات بانکی هم نمایش داده شود */
  extended?: boolean;
  /** متن دکمهٔ پایین فرم — در فرم فاکتور خرید «و ادامه ثبت فاکتور خرید» اضافه می‌شود */
  submitLabel?: string;
  /** دکمهٔ انصراف پایین فرم — وقتی دکمهٔ بازگشت بالای فرم به همان صفحه برمی‌گردد، لازم نیست */
  showCancel?: boolean;
}

/** گزینه‌های فیلد بانک — قابل جستجو و تایپ نام دلخواه */
const BANK_OPTIONS = IRAN_BANK_NAMES.map((name) => ({ id: name, name }));

/** شماره کارت ۱۶ رقمی به صورت ۴ رقم ۴ رقم با « - » بین آن‌ها */
function formatCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 - ");
}

type FormState = {
  name: string;
  shop_name: string;
  mobile: string;
  business_phone: string;
  national_id: string;
  economic_code: string;
  address: string;
  bank_name: string;
  bank_account_name: string;
  bank_card_number: string;
  bank_iban: string;
  postal_code: string;
  email: string;
  is_active: boolean;
};

const EMPTY_FORM: FormState = {
  name: "",
  shop_name: "",
  mobile: "",
  business_phone: "",
  national_id: "",
  economic_code: "",
  address: "",
  bank_name: "",
  bank_account_name: "",
  bank_card_number: "",
  bank_iban: "",
  postal_code: "",
  email: "",
  is_active: true,
};


/**
 * ثبت/ویرایش طرف حساب به‌صورت فرم تمام‌عرض داخل پنل فاکتور خرید.
 *
 * برخلاف فرم تامین‌کننده، این‌جا فقط هویت طرف حساب ثبت می‌شود؛ کاربر یا پنل
 * فروش ساخته نمی‌شود.
 */
export function PartyFormPanel({
  party,
  onClose,
  onSaved,
  initialName,
  extended = false,
  submitLabel,
  showCancel = true,
}: PartyFormPanelProps) {
  const { locale } = useLocale();
  const create = useCreateParty();
  const update = useUpdateParty();
  // فرم فقط هنگام باز شدن mount می‌شود، پس مقدار اولیه از props کافی است
  const initialForm: FormState = party
    ? {
        name: party.name ?? "",
        shop_name: party.shop_name ?? "",
        mobile: party.mobile ?? "",
        business_phone: party.business_phone ?? "",
        national_id: party.national_id ?? "",
        economic_code: party.economic_code ?? "",
        address: party.address ?? "",
        bank_name: party.bank_details?.bank_name ?? "",
        bank_account_name: party.bank_details?.bank_account_name ?? "",
        bank_card_number: party.bank_details?.card_number ?? "",
        bank_iban: (party.bank_details?.iban ?? "").toUpperCase().replace(/^IR/, "").replace(/\D/g, "").slice(0, 24),
        postal_code: party.postal_code ?? "",
        email: party.email ?? "",
        is_active: party.is_active ?? true,
      }
    : { ...EMPTY_FORM, name: initialName ?? "" };
  const [form, setForm] = useState<FormState>(initialForm);
  const [location, setLocation] = useState<ProvinceCityValue>({
    provinceId: null,
    provinceName: party?.province ?? "",
    cityName: party?.city ?? "",
    cityId: party?.city_id ?? null,
  });
  // در ثبت جدید فوکوس روی اولین فیلد خالی می‌رود (نام اگر پیش‌پر باشد، بعدی)
  const firstEmptyField =
    party === null
      ? (["name", "mobile", "national_id", "economic_code", "address"] as const).find(
          (field) => initialForm[field].trim() === ""
        )
      : undefined;
  const [nameError, setNameError] = useState<string | null>(null);
  const isEdit = party !== null;
  const submitting = create.isPending || update.isPending;

  const setField = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const submit = () => {
    if (form.name.trim() === "") {
      // خطای فیلد خالی داخل خود فیلد نمایش داده می شود
      setNameError("نام طرف حساب را وارد کنید.");
      return;
    }
    const payload = {
      name: form.name.trim(),
      ...(form.mobile.trim() ? { mobile: form.mobile.trim() } : {}),
      ...(form.national_id.trim() ? { national_id: form.national_id.trim() } : {}),
      ...(form.economic_code.trim() ? { economic_code: form.economic_code.trim() } : {}),
      ...(form.address.trim() ? { address: form.address.trim() } : {}),
      ...(extended
        ? {
            ...(form.business_phone.trim() ? { business_phone: form.business_phone.trim() } : {}),
            ...(location.cityId != null ? { city_id: location.cityId } : {}),
            ...(form.bank_name.trim() ? { bank_name: form.bank_name.trim() } : {}),
            ...(form.bank_account_name.trim()
              ? { bank_account_name: form.bank_account_name.trim() }
              : {}),
            ...(form.bank_card_number.trim() ? { bank_card_number: form.bank_card_number.trim() } : {}),
            ...(form.bank_iban.trim() ? { bank_iban: `IR${form.bank_iban.trim()}` } : {}),
            ...(isEdit && form.shop_name.trim() ? { shop_name: form.shop_name.trim() } : {}),
            ...(form.postal_code.trim() ? { postal_code: form.postal_code.trim() } : {}),
            ...(form.email.trim() ? { email: form.email.trim() } : {}),
            ...(isEdit ? { is_active: form.is_active } : {}),
          }
        : {}),
    };
    const onSuccess = (saved: AdminParty) => {
      onSaved(saved);
      onClose();
    };
    const onError = (e: Error) => appToast.error(e.message);
    if (isEdit) {
      update.mutate({ id: party.id, ...payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      noValidate
      className={ADMIN_USER_FORM_FILL_CLASS}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {isEdit ? "ویرایش طرف حساب" : "ثبت طرف حساب جدید"}
        </h1>
        <button type="button" onClick={onClose} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>بازگشت</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS} data-field-menu-boundary>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {extended ? (
            <div className={ADMIN_USER_SCROLL_BODY_CLASS}>
              {/* ردیف ۱: نام طرف حساب ۳٫۲fr · نام فروشگاه ۳٫۲fr · کد ملی ۱٫۸ ·
                  کد اقتصادی ۲٫۲ (کد ۱۴ رقمی کامل دیده شود) · موبایل ۱٫۸fr */}
              <div className="grid shrink-0 grid-cols-2 items-stretch gap-2 lg:grid-cols-[3.2fr_3.2fr_1.8fr_1.8fr_2.2fr]">
                <Input
                  id="party-form-name"
                  label="نام طرف حساب"
                  autoFocus={firstEmptyField === "name"}
                  value={form.name}
                  error={nameError ?? undefined}
                  inlineError
                  onErrorDismiss={() => setNameError(null)}
                  onChange={(e) => {
                    setField("name", e.target.value);
                    if (nameError) setNameError(null);
                  }}
                />
                <Input
                  id="party-form-shop-name"
                  label="نام فروشگاه"
                  value={form.shop_name}
                  readOnly={!isEdit || !party?.supplier_id}
                  placeholder="—"
                  onChange={(e) => setField("shop_name", e.target.value)}
                />
                <Input
                  id="party-form-mobile"
                  label="شماره موبایل"
                  autoFocus={firstEmptyField === "mobile"}
                  dir="ltr"
                  inputMode="tel"
                  contentCenter={locale === "fa"}
                  inputClassName={locale === "fa" ? "text-center" : ""}
                  value={phoneDisplayValue(form.mobile, locale)}
                  onChange={(e) =>
                    setField("mobile", applyGroupedPhoneDisplay(e.currentTarget, locale).digits)
                  }
                />
                <Input
                  id="party-form-national-id"
                  label="کد ملی"
                  autoFocus={firstEmptyField === "national_id"}
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={10}
                  value={ensureDigitsForLocale(form.national_id, locale)}
                  onChange={(e) =>
                    setField("national_id", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))
                  }
                />
                <Input
                  id="party-form-economic-code"
                  label="کد اقتصادی"
                  autoFocus={firstEmptyField === "economic_code"}
                  dir="ltr"
                  inputMode="numeric"
                  // شماره اقتصادی جدید: ۱۱ رقم (حقوقی) یا ۱۴ رقم (حقیقی)؛ ۱۲ رقمی قدیمی هم دیده می‌شود
                  maxLength={14}
                  value={ensureDigitsForLocale(form.economic_code, locale)}
                  onChange={(e) =>
                    setField("economic_code", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))
                  }
                />
              </div>

              {/* ردیف ۲: تلفن اضطراری ۲٫۵fr (ابتدای ردیف) · نام بانک ۳٫۵fr (لیست
                  بازشوندهٔ قابل جستجو و تایپ آزاد) · صاحب حساب ۳fr · کارت ۴fr ·
                  شبا ۵fr — هم‌اندازهٔ ردیف بانک فرم ویرایش کاربر */}
              <div className="grid shrink-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-[2.5fr_3.5fr_3fr_4fr_5fr]">
                <Input
                  id="party-form-business-phone"
                  label="تلفن اضطراری"
                  dir="ltr"
                  inputMode="tel"
                  contentCenter={locale === "fa"}
                  inputClassName={locale === "fa" ? "text-center" : ""}
                  value={formatMobileForDisplay(form.business_phone, locale)}
                  onChange={(e) => {
                    // همان گروه‌بندی موبایل/تلفن فرم همکار (۴-۳-۴ یا ۳-۴-۴)
                    const { digits } = applyGroupedPhoneDisplay(e.currentTarget, locale);
                    setField("business_phone", digits.slice(0, 11));
                  }}
                />
                <SearchableSelect
                  label="نام بانک"
                  placeholder="انتخاب یا تایپ کنید"
                  searchPlaceholder="جستجوی بانک…"
                  options={BANK_OPTIONS}
                  value={form.bank_name}
                  selectedId={form.bank_name || null}
                  allowCustom
                  onChange={(name) => setField("bank_name", name)}
                />
                <Input
                  id="party-form-bank-account-name"
                  label="نام صاحب حساب"
                  value={form.bank_account_name}
                  onChange={(e) => setField("bank_account_name", e.target.value)}
                />
                <Input
                  id="party-form-bank-card"
                  label="شماره کارت"
                  dir="ltr"
                  inputMode="numeric"
                  value={ensureDigitsForLocale(formatCardNumber(form.bank_card_number), locale)}
                  onChange={(e) =>
                    setField(
                      "bank_card_number",
                      normalizeAmountDigits(e.target.value)
                        .replace(/[^\d]/g, "")
                        .slice(0, 16)
                    )
                  }
                />
                <Input
                  id="party-form-bank-iban"
                  label="شماره شبا"
                  dir="ltr"
                  value={`IR - ${ensureDigitsForLocale(form.bank_iban, locale)}`}
                  onChange={(e) =>
                    setField(
                      "bank_iban",
                      normalizeAmountDigits(e.target.value)
                        .replace(/[^\d]/g, "")
                        .slice(0, 24)
                    )
                  }
                />
              </div>

              {/* ردیف ۳: استان ۳fr، شهر ۳fr، کد پستی ۲fr، ایمیل ۴fr */}
              <div className="grid shrink-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_2fr_4fr]">
                <ProvinceCityFields
                  value={location}
                  onChange={setLocation}
                  renderInline
                  cityAllowCustom={false}
                />
                <Input
                  id="party-form-postal-code"
                  label="کد پستی"
                  dir="ltr"
                  inputMode="numeric"
                  maxLength={10}
                  value={ensureDigitsForLocale(form.postal_code, locale)}
                  onChange={(e) =>
                    setField(
                      "postal_code",
                      normalizeAmountDigits(e.target.value)
                        .replace(/[^\d]/g, "")
                        .slice(0, 10)
                    )
                  }
                />
                <Input
                  id="party-form-email"
                  label="ایمیل"
                  dir="ltr"
                  inputMode="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setField("email", e.target.value)}
                />
              </div>

              {/* ردیف ۴: آدرس — ارتفاع مثل فیلد آدرس فرم همکار */}
              <div className="shrink-0 space-y-1">
                <label
                  htmlFor="party-form-address"
                  className="block text-sm font-dana-medium text-zinc-700 dark:text-white"
                >
                  آدرس
                </label>
                <textarea
                  id="party-form-address"
                  autoFocus={firstEmptyField === "address"}
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                  className={ADMIN_USER_CREATE_USER_ADDRESS_CLASS}
                />
              </div>

              {isEdit && (
                <label className="flex shrink-0 items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setField("is_active", e.target.checked)}
                    className="h-4 w-4 accent-orange-400"
                  />
                  طرف حساب فعال است
                </label>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                id="party-form-name"
                label="نام طرف حساب"
                autoFocus={firstEmptyField === "name"}
                value={form.name}
                error={nameError ?? undefined}
                inlineError
                onErrorDismiss={() => setNameError(null)}
                onChange={(e) => {
                  setField("name", e.target.value);
                  if (nameError) setNameError(null);
                }}
              />
              <Input
                id="party-form-mobile"
                label="شماره موبایل"
                autoFocus={firstEmptyField === "mobile"}
                dir="ltr"
                inputMode="tel"
                value={phoneDisplayValue(form.mobile, locale)}
                onChange={(e) => setField("mobile", applyGroupedPhoneDisplay(e.currentTarget, locale).digits)}
              />
              <Input
                id="party-form-national-id"
                label="کد ملی"
                autoFocus={firstEmptyField === "national_id"}
                dir="ltr"
                inputMode="numeric"
                maxLength={10}
                value={ensureDigitsForLocale(form.national_id, locale)}
                onChange={(e) => setField("national_id", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))}
              />
              <Input
                id="party-form-economic-code"
                label="کد اقتصادی"
                autoFocus={firstEmptyField === "economic_code"}
                dir="ltr"
                inputMode="numeric"
                maxLength={14}
                value={ensureDigitsForLocale(form.economic_code, locale)}
                onChange={(e) => setField("economic_code", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))}
              />
              <div className="shrink-0 space-y-1">
                <label
                  htmlFor="party-form-address"
                  className="block text-sm font-dana-medium text-zinc-700 dark:text-white"
                >
                  آدرس
                </label>
                <textarea
                  id="party-form-address"
                  autoFocus={firstEmptyField === "address"}
                  value={form.address}
                  onChange={(e) => setField("address", e.target.value)}
                  className={ADMIN_USER_CREATE_USER_ADDRESS_CLASS}
                />
              </div>
            </div>
          )}

          {/* باتم‌ها همیشه در پایین فرم */}
          <div className="mt-auto flex gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap`}
            >
              {submitting
                ? "در حال ذخیره…"
                : submitLabel ?? (isEdit ? "ذخیره تغییرات" : "ثبت طرف حساب")}
            </button>
            {showCancel && (
              <button
                type="button"
                onClick={onClose}
                className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
              >
                انصراف
              </button>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
