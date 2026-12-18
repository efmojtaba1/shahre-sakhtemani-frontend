"use client";

import type { Dispatch, KeyboardEvent, SetStateAction } from "react";
import { Input } from "@/components/atoms/Input";
import { normalizeAmountDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";
import { formatPhoneDisplay } from "./pos-format";
import type { PosCustomer } from "./PosFormSections";

export interface PosCustomerPhoneFieldProps {
  customer: PosCustomer;
  /** در حالت مشتری انتخاب‌شده با موبایل ثبت‌شده قفل است */
  phoneEditable: boolean;
  /** در حالت رسمی فیلد دو ستون موبایل را می‌گیرد */
  issueInvoice: boolean;
  isMobileViewport: boolean;
  locale: LocaleCode;
  setCustomer: Dispatch<SetStateAction<PosCustomer>>;
  onBlur: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  t: (key: string) => string;
  /** بدون پلیس هولدر (فرم خرید: عرض فیلد کم است) */
  hidePlaceholder?: boolean;
  /** پدینگ افقی کمتر تا شماره ۱۱ رقمی در ستون باریک کامل دیده شود */
  densePadding?: boolean;
}

/** فیلد موبایل مشتری در نوار بالای POS */
export function PosCustomerPhoneField({
  customer,
  phoneEditable,
  issueInvoice,
  isMobileViewport,
  locale,
  setCustomer,
  onBlur,
  onKeyDown,
  t,
  hidePlaceholder = false,
  densePadding = false,
}: PosCustomerPhoneFieldProps) {
  return (
    <div className={`text-center ${issueInvoice ? "max-lg:col-span-2" : ""}`}>
      <Input
        id="pos-customer-phone-input"
        label={t("admin.posCustomerPhone")}
        dir="ltr"
        inputMode="numeric"
        contentCenter
        enterAdvancesFocus={false}
        readOnly={!phoneEditable}
        className={`text-center placeholder:whitespace-nowrap ${densePadding ? "px-2.5!" : ""}`}
        inputClassName="whitespace-nowrap placeholder:text-xs sm:placeholder:text-sm"
        value={formatPhoneDisplay(customer.phone, locale, isMobileViewport)}
        placeholder={
          hidePlaceholder
            ? undefined
            : phoneEditable
              ? isMobileViewport
                ? "ورود موبایل"
                : "موبایل را وارد کنید"
              : locale === "fa"
                ? "—"
                : "-"
        }
        onChange={(event) => {
          if (!phoneEditable) return;
          const digits = normalizeAmountDigits(event.target.value)
            .replace(/\D/g, "")
            .slice(0, locale === "fa" ? 11 : 20);
          const phone =
            locale !== "fa" || digits.length === 0
              ? digits
              : digits[0] !== "0"
                ? ""
                : digits.length > 1 && digits[1] !== "9"
                  ? "0"
                  : digits;
          setCustomer((current) => ({
            ...current,
            phone,
          }));
        }}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
      />
    </div>
  );
}
