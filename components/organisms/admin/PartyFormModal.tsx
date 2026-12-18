"use client";

import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { useCreateParty, useUpdateParty } from "@/hooks/queries/use-admin-parties";
import type { AdminParty } from "@/hooks/queries/use-admin-parties";

export interface PartyFormModalProps {
  /** party = ویرایش، null = ثبت جدید */
  party: AdminParty | null;
  onClose: () => void;
  /** بعد از ذخیره: طرف حساب تازه برای انتخاب در فرم فاکتور */
  onSaved: (party: AdminParty) => void;
}

type FormState = {
  name: string;
  mobile: string;
  national_id: string;
  economic_code: string;
  address: string;
};

const EMPTY_FORM: FormState = { name: "", mobile: "", national_id: "", economic_code: "", address: "" };

/**
 * ثبت/ویرایش طرف حساب از فرم فاکتور خرید.
 *
 * برخلاف فرم تامین‌کننده، این‌جا فقط هویت طرف حساب ثبت می‌شود؛ کاربر یا پنل
 * فروش ساخته نمی‌شود.
 */
export function PartyFormModal({ party, onClose, onSaved }: PartyFormModalProps) {
  const { locale } = useLocale();
  const create = useCreateParty();
  const update = useUpdateParty();
  // فرم فقط هنگام باز شدن mount می‌شود (کلید در والد)، پس مقدار اولیه از props کافی است
  const [form, setForm] = useState<FormState>(() =>
    party
      ? {
          name: party.name ?? "",
          mobile: party.mobile ?? "",
          national_id: party.national_id ?? "",
          economic_code: party.economic_code ?? "",
          address: party.address ?? "",
        }
      : EMPTY_FORM
  );
  const [error, setError] = useState("");
  const isEdit = party !== null;
  const submitting = create.isPending || update.isPending;

  const setField = (field: keyof FormState, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const submit = () => {
    setError("");
    if (form.name.trim() === "") {
      setError("نام طرف حساب را وارد کنید.");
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
    const onError = (e: Error) => setError(e.message);
    if (isEdit) {
      update.mutate({ id: party.id, ...payload }, { onSuccess, onError });
    } else {
      create.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-3xl bg-white shadow-2xl dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-white/10">
          <h3 className="font-dana-demibold text-lg text-zinc-800 dark:text-white">
            {isEdit ? "ویرایش طرف حساب" : "ثبت طرف حساب جدید"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
            aria-label="بستن"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="scrollbar-ghost flex-1 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Input
                id="party-form-name"
                label="نام طرف حساب"
                value={form.name}
                onChange={(e) => setField("name", e.target.value)}
              />
            </div>
            <Input
              id="party-form-mobile"
              label="شماره موبایل"
              dir="ltr"
              inputMode="tel"
              value={ensureDigitsForLocale(form.mobile, locale)}
              onChange={(e) => setField("mobile", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))}
            />
            <Input
              id="party-form-national-id"
              label="کد ملی"
              dir="ltr"
              inputMode="numeric"
              maxLength={10}
              value={ensureDigitsForLocale(form.national_id, locale)}
              onChange={(e) => setField("national_id", normalizeAmountDigits(e.target.value).replace(/[^\d]/g, ""))}
            />
            <Input
              id="party-form-economic-code"
              label="کد اقتصادی"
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
              value={form.address}
              onChange={(e) => setField("address", e.target.value)}
            />
          </div>

          {error && <p className="mt-3 text-xs font-dana text-red-500">{error}</p>}
        </div>

        <div className="flex gap-2 border-t border-gray-100 px-5 py-4 dark:border-white/10">
          <button
            type="button"
            disabled={submitting}
            onClick={submit}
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
  );
}
