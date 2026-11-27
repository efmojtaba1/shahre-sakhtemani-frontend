"use client";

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
import {
  adminUserRoleLabel,
  adminUserShopFieldLabel,
  resolveAdminUserShopDisplay,
} from "@/lib/admin-user-display";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { normalizeAmountDigits, toPersianDigits } from "@/lib/i18n/format";
import { useAdminSettings } from "@/hooks/queries/use-admin-settings";
import {
  ADMIN_USER_CREATE_GRID_3_CLASS,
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
const READONLY_TEXTAREA_CLASS = `${READONLY_FIELD_CLASS} h-14 w-full shrink-0 resize-none rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none dark:border-white/20 dark:text-white`;

/**
 * آدرس وقتی کاربر هیچ مدرکی آپلود نکرده است.
 *
 * بلوک دکمه‌های مدارک (`AdminUserDocumentActions`) بیرون از بدنهٔ اسکرول و
 * چسبیده به پایین پنل است؛ برای کاربر بدون مدرک آن بلوک کلاً رندر نمی‌شود و
 * یک فضای خالی بی‌استفاده در پایین فرم می‌ماند. در این حالت آدرس
 * (`h-14` + `shrink-0`) با `flex-1` جای همان فضا را پر می‌کند. `min-h-14`
 * تضمین می‌کند در پنجرهٔ کوتاه از ارتفاع پایه کوچک‌تر نشود.
 */
const READONLY_TEXTAREA_FILL_CLASS = `${READONLY_FIELD_CLASS} min-h-14 w-full flex-1 resize-none rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none dark:border-white/20 dark:text-white`;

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
  const { data: siteSettings } = useAdminSettings();
  const { userId: currentUserId, isSuperAdmin } = useCurrentAdmin();
  const [statusError, setStatusError] = useState<string | null>(null);
  /** فرم مشاهده ↔ فرم ویرایش — عنوان و فوکوس در همین پنل عوض می‌شود */
  const [isEditing, setIsEditing] = useState(false);

  if (isLoading) {
    return <p className="font-dana text-gray-500">{t("common.loading")}</p>;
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

  const registeredDate = user.created_at
    ? formatDate(user.created_at)
    : "—";
  const registeredParts = t("admin.userRegisteredDate").split("{date}");
  const roleLabel = user.role_label?.trim() || adminUserRoleLabel(user.role, t);
  const isPartnerRole = user.role === "seller" || user.role === "supplier";
  const showShopField =
    user.role === "admin" || user.role === "supplier" || user.role === "seller";
  const shopDisplay = resolveAdminUserShopDisplay(
    user,
    siteSettings?.shop_name
  );
  const postalCode = user.postal_code?.trim() ?? "";
  const postalCodeDigits = normalizeAmountDigits(postalCode).replace(/\D/g, "");
  const displayedPostalCode =
    locale === "fa" && /^\d{10}$/.test(postalCodeDigits)
      ? toPersianDigits(postalCodeDigits)
      : displayValue(postalCode);
  /**
   * کاربر بدون مدرک: بلوک دکمه‌های مدارک در پایین پنل اصلاً رندر نمی‌شود
   * (`AdminUserDocumentActions` با لیست خالی null برمی‌گرداند)، پس فضایش
   * به آدرس داده می‌شود.
   */
  const hasDocuments = (user.documents ?? []).length > 0;
  const nationalCode = user.national_code?.trim() ?? "";
  const nationalCodeDigits = normalizeAmountDigits(nationalCode).replace(/\D/g, "");
  const displayedNationalCode =
    locale === "fa" && /^\d{10}$/.test(nationalCodeDigits)
      ? toPersianDigits(nationalCodeDigits)
      : displayValue(nationalCode);

  return (
    <div className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-4">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          {t("admin.userProfileTitle")}
        </h1>
        <div className="flex shrink-0 items-center gap-2">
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
        <div className={ADMIN_USER_PANEL_INNER_CLASS}>
        <div
          className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-3 ${ADMIN_USER_DIVIDER_CLASS}`}
        >
          <h2 className="flex min-w-0 flex-wrap items-center gap-3 font-dana-demibold text-lg text-zinc-700 dark:text-white">
            <span>{user.name}</span>
            <StatusBadge status={user.account_status} />
            {user.created_at && (
              <span className="text-sm font-dana font-normal text-gray-500 dark:text-gray-400">
                {registeredParts[0]}
                <span dir="ltr" className="inline-block tabular-nums">
                  {registeredDate}
                </span>
                {registeredParts[1]}
              </span>
            )}
          </h2>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <AdminUserTableActions
              userId={user.id}
              accountStatus={user.account_status}
              role={user.role}
              variant="detail"
              onError={setStatusError}
            />
          </div>
        </div>

        {statusError && (
          <p className="mb-3 shrink-0 text-sm font-dana text-red-500">{statusError}</p>
        )}

        <div className={`${ADMIN_USER_SCROLL_BODY_CLASS} gap-2`}>
          {/* موبایل: نام تمام‌عرض، موبایل/کد ملی/تماس اضطراری — دسکتاپ: چهارستون */}
          <div className="grid shrink-0 items-stretch grid-cols-2 gap-2 sm:grid-cols-4">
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
            {/* شماره تماس اضطراری — اختیاری؛ خالی یعنی ثبت نشده */}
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
          </div>

          {/*
            نقش / ایمیل / کیف پول / نام فروشگاه در یک ردیف.
            قبلاً نام فروشگاه برای نقش‌های مدیر یک ردیف جدا می‌گرفت و یک فیلد
            تنها، یک ردیف کامل ارتفاع (۷۴px) از پنل ثابت‌ارتفاع می‌خورد؛ نتیجه
            این بود که آدرس و دکمه‌های مدارک از پایین بیرون می‌زدند و فرم اسکرول
            می‌خورد. حالا چهارستونه می‌شود و همان فضا برای دکمه‌ها آزاد می‌ماند.
          */}
          <div
            className={
              showShopField && !isPartnerRole
                ? "admin-user-detail-info-row grid shrink-0 items-stretch gap-2"
                : ADMIN_USER_CREATE_GRID_3_CLASS
            }
          >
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
            {/*
              واحد پول از داخل فیلد به لیبل منتقل شده — همان الگوی ستون مبلغ
              در لیست سفارشات: «موجودی کیف پول (تومان)». واحد از `unitLabel`
              می‌آید تا با تغییر واحد فروشگاه/زبان هم‌راستا بماند.
            */}
            <Input
              label={`${t("admin.userWalletBalance")} (${unitLabel})`}
              value={formatMoneyNoUnit(Number(user.wallet?.balance ?? 0))}
              readOnly
              fillHeight
              contentCenter
              className={`${READONLY_FIELD_CLASS} tabular-nums text-center`}
              inputClassName="text-center"
            />
            {showShopField && !isPartnerRole && (
              <Input
                label={adminUserShopFieldLabel(user.role, t)}
                value={displayValue(shopDisplay)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
            )}
          </div>

          <div
            className={
              isPartnerRole
                ? "admin-user-detail-partner-row grid shrink-0 items-stretch gap-2"
                : ADMIN_USER_CREATE_GRID_3_CLASS
            }
          >
            {isPartnerRole && (
              <Input
                label={adminUserShopFieldLabel(user.role, t)}
                value={displayValue(shopDisplay)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
            )}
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
          </div>

          {/*
            کاربر بدون مدرک: بلوک دکمه‌های مدارک پایین پنل رندر نمی‌شود، پس
            آدرس با flex-1 فضای باقی‌ماندهٔ فرم را پر می‌کند. کاربر دارای مدرک:
            ارتفاع فشردهٔ ثابت می‌ماند تا دکمه‌ها بیرون نزنند.
          */}
          <div
            className={
              hasDocuments
                ? "flex shrink-0 flex-col space-y-1"
                : "flex min-h-0 flex-1 flex-col space-y-1"
            }
          >
            <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.address")}
            </label>
            <textarea
              readOnly
              value={displayValue(user.street_address)}
              className={hasDocuments ? READONLY_TEXTAREA_CLASS : READONLY_TEXTAREA_FILL_CLASS}
            />
          </div>

        </div>

        {/*
          مدارک آپلودشده — دکمه‌های مشاهده/دانلود در پایین فرم، بیرون از ناحیهٔ
          اسکرول. اگر داخل بدنهٔ اسکرول می‌ماندند، برای نقش‌هایی که فیلد بیشتری
          دارند از دید خارج می‌شدند؛ حالا همیشه چسبیده به پایین پنل دیده می‌شوند.
        */}
        <AdminUserDocumentActions
          userId={user.id}
          documents={user.documents ?? []}
        />
        </div>
      </div>
    </div>
  );
}
