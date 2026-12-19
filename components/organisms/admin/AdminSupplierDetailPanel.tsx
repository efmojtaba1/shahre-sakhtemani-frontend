"use client";

import { AdminToggleLabel } from "@/components/molecules/admin/AdminToggleLabel";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/atoms/Input";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminSupplier,
  useApproveSupplier,
  useRejectSupplier,
  useUpdateSupplierAccountActive,
} from "@/hooks/queries/use-admin-suppliers";
import {
  isSupplierAccountActive,
  supplierApplicationDisplayStatus,
} from "@/lib/admin-supplier-display";
import {
  ADMIN_ACTION_DANGER,
  ADMIN_ACTION_SUCCESS,
  adminActionClassForTargetStatus,
} from "@/lib/admin-action-button-styles";
import { toast } from "react-toastify";
import { AdminDocumentPreviewModal } from "@/components/molecules/admin/AdminDocumentPreviewModal";
import { AdminSupplierDocumentActions } from "@/components/molecules/admin/AdminSupplierDocumentActions";
import { AdminSupplierEditPanel } from "@/components/organisms/admin/AdminSupplierEditPanel";
import { AdminSupplierRejectModal } from "@/components/molecules/admin/AdminSupplierRejectModal";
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
import { mutationErrorMessage } from "@/lib/query/mutation-error";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";

interface AdminSupplierDetailPanelProps {
  supplierId: string;
  backHref?: string;
  /** نمایش پروفایل همکار تأییدشده (لیست همکاران) */
  partnerView?: boolean;
}

type SupplierDocument = { label: string; url: string };

const PAGE_STACK_CLASS =
  "space-y-3 lg:sticky lg:top-4 lg:flex lg:flex-col lg:h-[var(--dashboard-sidebar-collapsed-height)] lg:max-h-[var(--dashboard-sidebar-collapsed-height)] lg:overflow-hidden lg:gap-2 lg:rounded-2xl lg:border lg:border-border-subtle lg:bg-white lg:p-3 dark:lg:border-white/10 dark:lg:bg-zinc-900";
const PANEL_CLASS =
  "flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-white/10";
const DIVIDER_CLASS = "border-gray-100 dark:border-white/10";
const READONLY_FIELD_CLASS =
  "cursor-default !bg-transparent focus:ring-0 dark:!bg-transparent";
/**
 * آدرس در فرم مشاهده — حداکثر به اندازهٔ سه خط (سه اینتر).
 *
 * قبلاً `flex-1` بود و روی مانیتور بزرگ/تمام‌صفحه تا پایین پنل کش می‌آمد؛
 * حالا ارتفاعش با rows=3 (از خود textarea) قفل است و متن بیشتر داخل
 * همان کادر اسکرول می‌شود.
 */
const READONLY_TEXTAREA_CLASS = `${READONLY_FIELD_CLASS} w-full shrink-0 resize-none overflow-y-auto rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none dark:border-white/20 dark:text-white`;

const SECONDARY_ACTION_CLASS =
  "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-orange-300/40 px-3 py-2 text-sm font-dana text-orange-300 transition-all hover:border-orange-300/55 hover:text-orange-400 dark:border-orange-300/25 dark:text-orange-200 dark:hover:text-orange-100";

const STATUS_BADGE_ACTION_SIZE_CLASS =
  "!rounded-xl !px-3 !py-2 !text-sm !leading-none";

function SupplierDetailHeader({
  backLabel,
  titleLabel,
  backHref,
  action,
}: {
  backLabel: string;
  titleLabel: string;
  backHref: string;
  /** اکشن کنار دکمهٔ بازگشت — در RTL سمت راست آن قرار می‌گیرد */
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
        {titleLabel}
      </h1>
      <div className="flex shrink-0 items-center gap-2">
        {action}
        <Link href={backHref} className={SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>{backLabel}</span>
        </Link>
      </div>
    </div>
  );
}

function displayValue(value?: string) {
  return value?.trim() ? value : "—";
}

function splitSupplierDocuments(documents: SupplierDocument[]) {
  const national =
    documents.find((d) => /کارت ملی|national\s*id/i.test(d.label)) ??
    documents[0];
  const business =
    documents.find((d) => /مجوز|کسب|business|license/i.test(d.label)) ??
    documents.find((d) => d !== national) ??
    documents[1];

  return { national, business };
}

/**
 * جزئیات درخواست تأمین‌کننده — ادمین
 */
export function AdminSupplierDetailPanel({
  supplierId,
  backHref = "/admin/suppliers",
  partnerView = backHref.includes("/admin/suppliers/partners"),
}: AdminSupplierDetailPanelProps) {
  const router = useRouter();
  const { t, formatDate, locale } = useLocale();
  const pageTitle = partnerView
    ? t("admin.viewPartnerInfo")
    : t("admin.reviewSupplierApplication");
  const { data: app, isLoading } = useAdminSupplier(supplierId);
  const approve = useApproveSupplier();
  const reject = useRejectSupplier();
  const updateAccount = useUpdateSupplierAccountActive();
  const [previewDoc, setPreviewDoc] = useState<SupplierDocument | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  /** فرم ویرایش اطلاعات همکار (جایگزین همین صفحه می‌شود) */
  const [editing, setEditing] = useState(false);

  // خطای mutation را به‌جای سکوت به کاربر نشان بده (پیام خود سرور)
  const showActionError = (err: unknown) =>
    toast.error(
      mutationErrorMessage(err, t("common.error"), t("admin.requestTimeout"))
    );

  if (editing) {
    // همان قاب کلی فرم مشاهده (بوردر/پس‌زمینه/پدینگ دسکتاپ) دور فرم ویرایش هم باشد
    return (
      <div className={PAGE_STACK_CLASS}>
        <AdminSupplierEditPanel
          supplierId={Number(supplierId)}
          onBack={() => setEditing(false)}
          onSaved={() => setEditing(false)}
        />
      </div>
    );
  }

  if (isLoading) {
    return <AdminLoadingState />;
  }

  if (!app) {
    return (
      <div className="space-y-4">
        <SupplierDetailHeader
          backLabel={t("common.back")}
          titleLabel={pageTitle}
          backHref={backHref}
        />
        <p className="font-dana text-gray-500">{t("admin.supplierNotFound")}</p>
      </div>
    );
  }

  const requestDate = formatDate(app.created_at);
  const requestDateParts = t("admin.supplierRequestDate").split("{date}");
  const documents = app.documents ?? [];
  const { national, business } = splitSupplierDocuments(documents);
  const accountActive = isSupplierAccountActive(app);

  /**
   * نمایش اعداد مثل فرم مشاهده کاربر: در زبان فارسی ارقام فارسی می‌شوند،
   * کد ملی و کد پستی وسط‌چین و کد پستی به دو گروه ۵ رقمی تقسیم می‌شود.
   */
  const postalCode = app.postal_code?.trim() ?? "";
  const postalCodeDigits = normalizeAmountDigits(postalCode).replace(/\D/g, "");
  const groupedPostalCode = /^\d{10}$/.test(postalCodeDigits)
    ? `${postalCodeDigits.slice(0, 5)}-${postalCodeDigits.slice(5)}`
    : "";
  const displayedPostalCode =
    locale === "fa" && groupedPostalCode
      ? toPersianDigits(groupedPostalCode)
      : groupedPostalCode || displayValue(postalCode);
  const nationalCode = app.national_id?.trim() ?? "";
  const nationalCodeDigits = normalizeAmountDigits(nationalCode).replace(/\D/g, "");
  const displayedNationalCode =
    locale === "fa" && /^\d{10}$/.test(nationalCodeDigits)
      ? toPersianDigits(nationalCodeDigits)
      : displayValue(nationalCode);

  /**
   * دکمهٔ فعال/غیرفعال کردن حساب همکار — کنار دکمهٔ بازگشت در هدر صفحه
   * (در RTL سمت راست آن)، نه در هدر پنل کنار بج وضعیت.
   */
  const editAction = partnerView ? (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className={`${ADMIN_USER_SECONDARY_ACTION_CLASS} min-h-[38px] justify-center hover:bg-orange-300/20`}
    >
      <Icon name="pencil-square" className="h-4 w-4 shrink-0" />
      <span>{t("common.edit")}</span>
    </button>
  ) : undefined;

  const accountAction =
    app.status === "approved" ? (
      <button
        type="button"
        disabled={updateAccount.isPending}
        onClick={() =>
          updateAccount.mutate(
            {
              id: app.id,
              active: !accountActive,
            },
            {
              onSuccess: () =>
                toast.success(
                  accountActive
                    ? t("admin.supplierAccountAction.deactivateAccount")
                    : t("admin.supplierAccountAction.activateAccount")
                ),
              onError: showActionError,
            }
          )
        }
        className={adminActionClassForTargetStatus(accountActive ? "inactive" : "active")}
      >
        <AdminToggleLabel
          active={accountActive}
          activeLabel={t("admin.userAction.deactivate")}
          inactiveLabel={t("admin.userAction.activate")}
        />
      </button>
    ) : undefined;

  return (
    <div className={PAGE_STACK_CLASS}>
      <div className="shrink-0">
        <SupplierDetailHeader
          backLabel={t("common.back")}
          titleLabel={pageTitle}
          backHref={backHref}
          action={
            <>
              {accountAction}
              {editAction}
            </>
          }
        />
      </div>

      <div className={`${PANEL_CLASS} p-3`}>
        <div
          className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-3 ${DIVIDER_CLASS}`}
        >
          <h2 className="min-w-0 font-dana-demibold text-lg text-zinc-700 dark:text-white">
            {app.full_name}{" "}
            <span className="text-sm font-dana text-gray-500 dark:text-gray-400">
              ({" "}
              {requestDateParts[0]}
              <span dir="ltr" className="inline-block tabular-nums">
                {requestDate}
              </span>
              {requestDateParts[1]}{" "})
            </span>
          </h2>

          <div className="flex shrink-0 flex-wrap items-center gap-4">
            {app.status === "pending" && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={approve.isPending}
                  onClick={() =>
                    approve.mutate(app.id, {
                      onSuccess: () => {
                        toast.success(t("admin.supplierApproveSuccess"));
                        router.push(backHref);
                      },
                      onError: showActionError,
                    })
                  }
                  className={ADMIN_ACTION_SUCCESS}
                >
                  {t("common.approve")}
                </button>
                <button
                  type="button"
                  disabled={reject.isPending}
                  onClick={() => setRejectOpen(true)}
                  className={ADMIN_ACTION_DANGER}
                >
                  {t("admin.rejectSupplierRequest")}
                </button>
              </div>
            )}
            <StatusBadge
              status={supplierApplicationDisplayStatus(app)}
              className={STATUS_BADGE_ACTION_SIZE_CLASS}
            />
          </div>
        </div>

        <div className="admin-form-40 admin-detail-tight admin-detail-address-2 flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden">
          <div className="flex shrink-0 flex-col gap-2.5">
            {/* ردیف اول هویت همکار: نام فروشگاه ۴ · موبایل ۱٫۸ · کد اقتصادی ۲٫۶
                (۱۴ رقم کامل دیده شود) · کد ملی ۱٫۸ · تماس اضطراری ۱٫۸ */}
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[4.4fr_1.8fr_1.8fr_2.2fr_1.8fr]">
              <Input
                label={t("admin.shopName")}
                value={displayValue(app.shop_name)}
                readOnly
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("admin.mobile")}
                value={
                  app.mobile?.trim()
                    ? formatMobileForDisplay(app.mobile, locale)
                    : "—"
                }
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              <Input
                label={t("admin.nationalId")}
                value={displayedNationalCode}
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              <Input
                label={t("admin.economicCode")}
                value={displayValue(app.economic_code)}
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              <Input
                label={t("admin.secondaryPhone")}
                value={
                  app.secondary_phone?.trim()
                    ? formatMobileForDisplay(app.secondary_phone, locale)
                    : "—"
                }
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
            </div>

            {/* ردیف دوم: زمینه همکاری ۲٫۵fr · بانک ۳٫۵fr · صاحب حساب ۳fr ·
                کارت ۴fr · شبا ۵fr — هم‌چیدمان با ردیف بانک فرم ویرایش کاربر */}
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[2.5fr_3.5fr_3fr_4fr_5fr]">
              <Input
                label={t("admin.cooperationField")}
                value={displayValue(app.cooperation_role)}
                readOnly
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="نام بانک"
                value={displayValue(app.bank_details?.bank_name ?? undefined)}
                readOnly
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="نام صاحب حساب"
                value={displayValue(app.bank_details?.bank_account_name ?? undefined)}
                readOnly
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="شماره کارت"
                value={
                  app.bank_details?.card_number
                    ? ensureDigitsForLocale(
                        formatCardNumber((app.bank_details?.card_number ?? "").replace(/\D/g, "")),
                        locale
                      )
                    : "—"
                }
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              <Input
                label="شماره شبا"
                value={
                  app.bank_details?.iban
                    ? `IR - ${ensureDigitsForLocale(
                        (app.bank_details?.iban ?? "").toUpperCase().replace(/^IR/, "").replace(/\D/g, ""),
                        locale
                      )}`
                    : "—"
                }
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
            </div>

            {/* ردیف سوم: استان ۳ · شهر ۳ · کد پستی ۲ · ایمیل ۴ */}
            <div className="grid shrink-0 items-stretch gap-2 grid-cols-2 lg:grid-cols-[3fr_3fr_2fr_4fr]">
              <Input
                label={t("address.province")}
                value={displayValue(app.province)}
                readOnly
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("address.city")}
                value={displayValue(app.city)}
                readOnly
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label={t("admin.postalCode")}
                value={displayedPostalCode}
                readOnly
                dir="ltr"
                contentCenter={locale === "fa"}
                className={`${READONLY_FIELD_CLASS} ${locale === "fa" ? "text-center" : ""}`}
                inputClassName={locale === "fa" ? "text-center" : ""}
              />
              <Input
                label={t("admin.email")}
                value={displayValue(app.email)}
                readOnly
                dir="ltr"
                className={READONLY_FIELD_CLASS}
              />
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-1 overflow-hidden">
            <label className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white">
              {t("admin.address")}
            </label>
            <textarea
              readOnly
              rows={3}
              value={displayValue(app.street_address ?? app.address)}
              className={READONLY_TEXTAREA_CLASS}
            />
          </div>

        </div>

        {/* مدارک (آپلود/مشاهده) در پایین فرم */}
        <div className="mt-2 shrink-0">
          <div className="grid gap-2 sm:grid-cols-2">
            <AdminSupplierDocumentActions
              doc={national}
              fallbackLabel={t("admin.uploadNationalCardShort")}
              onView={setPreviewDoc}
            />
            <AdminSupplierDocumentActions
              doc={business}
              fallbackLabel={t("admin.uploadBusinessLicenseShort")}
              onView={setPreviewDoc}
            />
          </div>
        </div>
      </div>

      <AdminDocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      <AdminSupplierRejectModal
        open={rejectOpen}
        supplierName={app.full_name}
        isPending={reject.isPending}
        onClose={() => setRejectOpen(false)}
        onConfirm={(reason) =>
          reject.mutate(
            { id: app.id, reason },
            {
              onSuccess: () => {
                setRejectOpen(false);
                toast.success(t("admin.supplierRejectSuccess"));
                router.push(backHref);
              },
              onError: showActionError,
            }
          )
        }
      />
    </div>
  );
}
