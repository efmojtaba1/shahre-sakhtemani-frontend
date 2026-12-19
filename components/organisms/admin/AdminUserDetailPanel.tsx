"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { AdminUserTableActions } from "@/components/molecules/admin/AdminUserTableActions";
import { AdminUserDocumentActions } from "@/components/molecules/admin/AdminUserDocumentActions";
import { AdminUserEditPanel } from "@/components/organisms/admin/AdminUserEditPanel";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { useAdminUser } from "@/hooks/queries/use-admin-users";
import { useCurrentAdmin } from "@/hooks/queries/use-current-admin";
import { adminUserRoleLabel } from "@/lib/admin-user-display";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import {
  ensureDigitsForLocale,
  normalizeAmountDigits,
  toPersianDigits,
} from "@/lib/i18n/format";

/** شماره کارت ۱۶ رقمی: ۴ رقم ۴ رقم با « - » */
function formatCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 - ");
}
import {
  ADMIN_USER_DIVIDER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_PANEL_INNER_CLASS,
  ADMIN_USER_SCROLL_BODY_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";

/**
 * فیلدهای فقط‌خواندنی فرم مشاهده:
 * - cursor-default: نشانگر ماوس به شکل متن درنمی‌آید
 * - caret-transparent: کرسر چشمک‌زن داخل فیلد دیده نمی‌شود (input با readOnly هنوز فوکوس می‌گیرد)
 * - focus:ring-0: هاله فوکوس حذف می‌شود
 */
const READONLY_FIELD_CLASS =
  "cursor-default caret-transparent select-text !bg-transparent focus:ring-0 dark:!bg-transparent";
/**
 * فیلد آدرس در فرم مشاهده — ارتفاع ثابت و فشرده.
 *
 * قبلاً `flex-1` بود و فضای باقی‌ماندهٔ پنل را می‌گرفت؛ چون ارتفاع پنل ثابت
 * (هم‌تراز سایدبار) است، با هر نقش و هر تعداد فیلد، ارتفاع آدرس تغییر می‌کرد و
 * دکمه‌های پایین یا بیرون می‌زدند یا فرم اسکرول می‌خورد. حالا ارتفاع ثابت است
 * و باقی فضا آزاد می‌ماند تا دکمه‌های مدارک و ثبت همیشه کامل دیده شوند.
 */
const READONLY_TEXTAREA_CLASS = `${READONLY_FIELD_CLASS} h-16 w-full shrink-0 resize-none rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none dark:border-white/20 dark:text-white`;

/**
 * اندازهٔ بج وضعیت — دقیقاً همان بج فرم مشاهده اطلاعات همکار
 * (AdminSupplierDetailPanel.STATUS_BADGE_ACTION_SIZE_CLASS) تا در دو فرم
 * هم‌اندازه دیده شود.
 */
const STATUS_BADGE_ACTION_SIZE_CLASS =
  "!rounded-xl !px-3 !py-2 !text-sm !leading-none";


function displayValue(value?: string) {
  return value?.trim() ? value : "—";
}

interface AdminUserDetailPanelProps {
  userId: number;
  onBack: () => void;
}

export function AdminUserDetailPanel({
  userId,
  onBack,
}: AdminUserDetailPanelProps) {
  const { t, formatDate, locale } = useLocale();
  const { formatMoneyNoUnit, unitLabel } = useCurrency();
  const {
    data: user,
    isLoading,
    isError,
    error,
    refetch,
  } = useAdminUser(userId);
  const { userId: currentUserId, isSuperAdmin } = useCurrentAdmin();
  const [statusError, setStatusError] = useState<string | null>(null);
  /** فرم مشاهده ↔ فرم ویرایش — عنوان و فوکوس در همین پنل عوض می‌شود */
  const [isEditing, setIsEditing] = useState(false);

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">
          {error instanceof Error ? error.message : t("admin.usersLoadError")}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
            {t("admin.userProfileTitle")}
          </h1>
          <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
        <p className="font-dana text-gray-500">{t("admin.userNotFound")}</p>
      </div>
    );
  }

  /**
   * مدیر ارشد یک نقش سیستمی است: رکوردش فقط توسط خودش ویرایش می‌شود.
   * برای بقیه، دکمهٔ ویرایش اصلاً رندر نمی‌شود (بک‌اند هم ۴۰۳ می‌دهد).
   */
  const isSuperAdminRecord = user.role === "super_admin";
  const isOwnSuperAdminRecord =
    isSuperAdminRecord && isSuperAdmin && currentUserId === user.id;
  const canEditThisUser = !isSuperAdminRecord || isOwnSuperAdminRecord;

  // فرم ویرایش — عنوان «ویرایش کاربر»، فوکوس روی اولین فیلد خالی
  if (isEditing) {
    return (
      <AdminUserEditPanel
        userId={user.id}
        onBack={() => setIsEditing(false)}
        onSaved={() => {
          setIsEditing(false);
          refetch();
        }}
      />
    );
  }

  // UserResource تاریخ خام created_at را نمی‌فرستد و فقط created_at_jalali دارد؛
  // اگر created_at خام نبود، همان تاریخ شمسی آماده (فقط بخش تاریخ) نمایش داده
  // می‌شود تا فیلد تاریخ عضویت هیچ‌وقت خالی نماند.
  const jalaliRegisteredDate = user.created_at_jalali?.trim().split(" ")[0] ?? "";
  const registeredDate = user.created_at
    ? formatDate(user.created_at)
    : jalaliRegisteredDate
      ? locale === "fa"
        ? toPersianDigits(jalaliRegisteredDate)
        : jalaliRegisteredDate
      : null;
  const registeredParts = t("admin.userRegisteredDate").split("{date}");
  const roleLabel = user.role_label?.trim() || adminUserRoleLabel(user.role, t);
  const isPartnerRole = user.role === "seller" || user.role === "supplier";
  /** نقش «کاربر عادی» — فقط برای این نقش چیدمان قبلی می‌ماند */
  const isPlainUserRole = user.role === "user" || user.role === "customer";
  // مدارک آپلودشده ممکن است برای نقش‌های دیگری مثل مدیر هم وجود داشته باشد.
  // مدیر ارشد صاحب فروشگاه/سایت است؛ دکمه‌های مدارک در پایین فرم برای او
  // نمایش داده نمی‌شوند (نه مدارک آپلودشده و نه خانه‌های غیرفعال مورد انتظار).
  const hasDocumentActions =
    !isSuperAdminRecord &&
    ((user.documents?.length ?? 0) > 0 ||
      !["user", "customer"].includes(user.role));
  const postalCode = user.postal_code?.trim() ?? "";
  const postalCodeDigits = normalizeAmountDigits(postalCode).replace(/\D/g, "");
  // کد پستی ۱۰ رقمی به دو گروه ۵ رقمی با خط تیره (۱۲۳۴۵-۶۷۸۹۰) نمایش داده می‌شود
  // تا خواندنش ساده‌تر باشد؛ مقدار خام کاربر و ارسال به API دست‌نخورده می‌ماند.
  const groupedPostalCode = /^\d{10}$/.test(postalCodeDigits)
    ? `${postalCodeDigits.slice(0, 5)}-${postalCodeDigits.slice(5)}`
    : "";
  const displayedPostalCode =
    locale === "fa" && groupedPostalCode
      ? toPersianDigits(groupedPostalCode)
      : groupedPostalCode || displayValue(postalCode);
  const nationalCode = user.national_code?.trim() ?? "";
  const nationalCodeDigits = normalizeAmountDigits(nationalCode).replace(/\D/g, "");
  const displayedNationalCode =
    locale === "fa" && /^\d{10}$/.test(nationalCodeDigits)
      ? toPersianDigits(nationalCodeDigits)
      : displayValue(nationalCode);
  /** شماره اضطراری — ردیف اول برای همکار/تامین کننده، ردیف آخر برای بقیه */
  const secondaryPhoneInput = (
    <Input
      label={t("admin.secondaryPhone")}
      value={
        user.secondary_phone?.trim()
          ? formatMobileForDisplay(user.secondary_phone, locale)
          : "—"
      }
      readOnly
      dir="ltr"
      fillHeight
      contentCenter={locale === "fa"}
      className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
      inputClassName={locale === "fa" ? "text-center" : ""}
    />
  );


  return (
    <div className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {t("admin.userProfileTitle")}
        </h1>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {/* فعال/غیرفعال کردن حساب — بالای فرم، هم‌شکل دکمه‌های لیست کاربران */}
          <AdminUserTableActions
            userId={user.id}
            accountStatus={user.account_status}
            role={user.role}
            variant="detail"
            onError={setStatusError}
          />
          {canEditThisUser && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className={ADMIN_USER_SECONDARY_ACTION_CLASS}
            >
              <Icon name="pencil-square" className="h-4 w-4 shrink-0" />
              <span>{t("common.edit")}</span>
            </button>
          )}
          <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>{t("common.back")}</span>
          </button>
        </div>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={`${ADMIN_USER_PANEL_INNER_CLASS} ${hasDocumentActions ? "admin-user-detail-compact-panel" : ""}`}>
        <div
          className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-3 ${ADMIN_USER_DIVIDER_CLASS}`}
        >
          {/* نام + تاریخ عضویت داخل پرانتز — هم‌شکل فرم مشاهده اطلاعات همکار */}
          <h2 className="min-w-0 font-dana-demibold text-lg text-zinc-700 dark:text-white">
            {user.name}{" "}
            {registeredDate && (
              <span className="text-sm font-dana font-normal text-gray-500 dark:text-gray-400">
                ({" "}
                {registeredParts[0]}
                <span dir="ltr" className="inline-block tabular-nums">
                  {registeredDate}
                </span>
                {registeredParts[1]}{" "})
              </span>
            )}
          </h2>

          {/* در RTL آخرین آیتم این ردیف چپ‌ترین است: بج وضعیت در گوشهٔ چپ فرم */}
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <StatusBadge
              status={user.account_status}
              className={STATUS_BADGE_ACTION_SIZE_CLASS}
            />
          </div>
        </div>

        {statusError && (
          <p className="mb-3 shrink-0 text-sm font-dana text-red-500">{statusError}</p>
        )}

        <div className={`${ADMIN_USER_SCROLL_BODY_CLASS} admin-form-42 gap-1.5 ${hasDocumentActions ? "admin-user-detail-compact" : ""}`}>
          {/* ردیف اول: نام، موبایل، کد ملی، نقش و (برای نقش‌های غیرهمکاری)
              ایمیل — همان چیدمان و همان عرض ستون‌های فرم ویرایش کاربر */}
          <div
            className={
              isPartnerRole
                ? "grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[3fr_2fr_2fr_2fr_3fr]"
                : "grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[3fr_2fr_2fr_2fr_3fr]"
            }
          >
            <Input
              label={t("checkout.fullName")}
              value={displayValue(user.name)}
              readOnly
              fillHeight
              className={`${READONLY_FIELD_CLASS} col-span-2 sm:col-span-1`}
            />
            <Input
              label={t("admin.mobile")}
              value={
                user.mobile?.trim()
                  ? formatMobileForDisplay(user.mobile, locale)
                  : "—"
              }
              readOnly
              dir="ltr"
              fillHeight
              contentCenter={locale === "fa"}
              className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
              inputClassName={locale === "fa" ? "text-center" : ""}
            />
            <Input
              label={t("admin.nationalId")}
              value={displayedNationalCode}
              readOnly
              dir="ltr"
              fillHeight
              contentCenter={locale === "fa"}
              className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
              inputClassName={locale === "fa" ? "text-center" : ""}
            />
            <Input
              label={t("admin.role")}
              value={roleLabel}
              readOnly
              fillHeight
              className={READONLY_FIELD_CLASS}
            />
            <Input
              label={t("admin.email")}
              value={displayValue(user.email)}
              readOnly
              dir="ltr"
              fillHeight
              className={READONLY_FIELD_CLASS}
            />
          </div>

          {/* اطلاعات بانکی — هم‌چیدمان با ردیف بانک فرم طرف حساب/همکار */}
          {/* ردیف دوم (همکار یا تامین کننده): نام فروشگاه ۳ · بانک ۳ · صاحب حساب ۳ ·
              کارت ۴ · شبا ۵ */}
          <div
            className={
              isPartnerRole
                ? "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_3fr_4fr_5fr]"
                : "grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_4fr_4fr]"
            }
          >
            {isPartnerRole && (
              <Input
                label={t("admin.shopName")}
                value={displayValue(user.shop_name)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
            )}
            <Input
              label="نام بانک"
              value={displayValue(user.bank_details?.bank_name ?? undefined)}
              readOnly
              fillHeight
              className={READONLY_FIELD_CLASS}
            />
            <Input
              label="نام صاحب حساب"
              value={displayValue(user.bank_details?.bank_account_name ?? undefined)}
              readOnly
              fillHeight
              className={READONLY_FIELD_CLASS}
            />
            <Input
              label="شماره کارت"
              value={
                user.bank_details?.card_number
                  ? ensureDigitsForLocale(
                      formatCardNumber((user.bank_details?.card_number ?? "").replace(/\D/g, "")),
                      locale
                    )
                  : "—"
              }
              readOnly
              dir="ltr"
              fillHeight
              contentCenter={locale === "fa"}
              className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
              inputClassName={locale === "fa" ? "text-center" : ""}
            />
            <Input
              label="شماره شبا"
              value={
                user.bank_details?.iban
                  ? `IR - ${ensureDigitsForLocale(
                      (user.bank_details?.iban ?? "").toUpperCase().replace(/^IR/, "").replace(/\D/g, ""),
                      locale
                    )}`
                  : "—"
              }
              readOnly
              dir="ltr"
              fillHeight
              contentCenter={locale === "fa"}
              className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
              inputClassName={locale === "fa" ? "text-center" : ""}
            />
          </div>

          {/* ردیف سوم (همکار یا تامین کننده): استان ۳ · شهر ۳ · کد پستی ۲ ·
              تماس اضطراری ۲ · موجودی کیف پول ۳ */}
          {isPartnerRole && (
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_2fr_2fr_3fr]">
              <Input
                label={t("address.province")}
                value={displayValue(user.province)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("address.city")}
                value={displayValue(user.city)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("admin.postalCode")}
                value={displayedPostalCode}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              {secondaryPhoneInput}
              {/* موجودی کیف پول در همین ردیف می ماند چون ردیف دیگری ندارد */}
              <Input
                label={`${t("admin.userWalletBalance")} (${unitLabel})`}
                value={formatMoneyNoUnit(Number(user.wallet?.balance ?? 0))}
                readOnly
                fillHeight
                contentCenter
                className={`${READONLY_FIELD_CLASS} tabular-nums text-center`}
                inputClassName="text-center"
              />
            </div>
          )}

          {/* ردیف سوم سایر نقش ها: استان · شهر · کد پستی · تماس اضطراری · کیف پول */}
          {!isPartnerRole && (
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_3fr_3fr_3fr]">
              <Input
                label={t("address.province")}
                value={displayValue(user.province)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("address.city")}
                value={displayValue(user.city)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("admin.postalCode")}
                value={displayedPostalCode}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              {secondaryPhoneInput}
              {/* موجودی کیف پول در همین ردیف می ماند چون ردیف دیگری ندارد */}
              <Input
                label={`${t("admin.userWalletBalance")} (${unitLabel})`}
                value={formatMoneyNoUnit(Number(user.wallet?.balance ?? 0))}
                readOnly
                fillHeight
                contentCenter
                className={`${READONLY_FIELD_CLASS} tabular-nums text-center`}
                inputClassName="text-center"
              />
            </div>
          )}
          <div
            className={`flex min-h-0 flex-col space-y-1 ${
              // نقشهای بدون دکمهٔ مدارک: فیلد آدرس مابقی فضای فرم را پر میکند
              hasDocumentActions ? "shrink-0" : "flex-1"
            }`}
          >
            <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.address")}
            </label>
            <textarea
              readOnly
              value={displayValue(user.street_address)}
              className={`${READONLY_TEXTAREA_CLASS} ${
                hasDocumentActions ? "" : "admin-user-detail-address min-h-14 flex-1 resize-none"
              }`}
            />
          </div>

        </div>

        {/*
          مدارک آپلودشده — دکمه‌های مشاهده/دانلود در پایین فرم، بیرون از ناحیهٔ
          اسکرول. اگر داخل بدنهٔ اسکرول می‌ماندند، برای نقش‌هایی که فیلد بیشتری
          دارند از دید خارج می‌شدند؛ حالا همیشه چسبیده به پایین پنل دیده می‌شوند.
        */}
        {!isSuperAdminRecord && (
          <div className="shrink-0" style={hasDocumentActions ? { paddingTop: 10 } : undefined}>
            <AdminUserDocumentActions
              userId={user.id}
              documents={user.documents ?? []}
              role={user.role}
            />
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
