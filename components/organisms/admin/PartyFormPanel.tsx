"use client";

import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { appToast } from "@/lib/toast";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import {
  ADMIN_USER_CREATE_ACTION_BUTTON_CLASS,
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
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
}

type FormState = {
  name: string;
  mobile: string;
  national_id: string;
  economic_code: string;
  address: string;
};

const EMPTY_FORM: FormState = { name: "", mobile: "", national_id: "", economic_code: "", address: "" };

/** فیلد قفل‌شده (زمینه همکاری) — پس‌زمینهٔ ملایم که فقط‌خواندنی بودن را نشان دهد */
const READONLY_INPUT_CLASS = "cursor-default bg-gray-50 dark:bg-white/5 text-zinc-500 dark:text-zinc-300";

/**
 * ثبت/ویرایش طرف حساب به‌صورت فرم تمام‌عرض داخل پنل فاکتور خرید.
 *
 * برخلاف فرم تامین‌کننده، این‌جا فقط هویت طرف حساب ثبت می‌شود؛ کاربر یا پنل
 * فروش ساخته نمی‌شود.
 */
export function PartyFormPanel({ party, onClose, onSaved, initialName }: PartyFormPanelProps) {
  const { locale } = useLocale();
  const create = useCreateParty();
  const update = useUpdateParty();
  // فرم فقط هنگام باز شدن mount می‌شود، پس مقدار اولیه از props کافی است
  const initialForm: FormState = party
    ? {
        name: party.name ?? "",
        mobile: party.mobile ?? "",
        national_id: party.national_id ?? "",
        economic_code: party.economic_code ?? "",
        address: party.address ?? "",
      }
    : { ...EMPTY_FORM, name: initialName ?? "" };
  const [form, setForm] = useState<FormState>(initialForm);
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

  const setField = (field: keyof FormState, value: string) =>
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

      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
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
            </div>
            <Input
              id="party-form-mobile"
              label="شماره موبایل"
              autoFocus={firstEmptyField === "mobile"}
              dir="ltr"
              inputMode="tel"
              value={ensureDigitsForLocale(form.mobile, locale)}
              onChange={(e) => setField("mobile", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))}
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
              // شماره اقتصادی جدید: ۱۱ رقم (حقوقی) یا ۱۴ رقم (حقیقی)؛ ۱۲ رقمی قدیمی هم دیده می‌شود
              maxLength={14}
              value={ensureDigitsForLocale(form.economic_code, locale)}
              onChange={(e) => setField("economic_code", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))}
            />
            <Input
              id="party-form-address"
              label="آدرس"
              autoFocus={firstEmptyField === "address"}
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
            />
            {/* زمینه همکاری طرف حساب ثابت است: طرف حساب با کسی معامله می‌کند که لزوماً پنل فروش ندارد */}
            <Input
              id="party-form-cooperation"
              label="زمینه همکاری"
              value="طرف حساب"
              readOnly
              inputClassName={READONLY_INPUT_CLASS}
            />
          </div>

          <div className="mt-1 flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap`}
            >
              {submitting ? "در حال ذخیره…" : isEdit ? "ذخیره تغییرات" : "ثبت طرف حساب"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
            >
              انصراف
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
