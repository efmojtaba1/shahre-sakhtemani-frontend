"use client";

import { useCallback, useMemo, useState } from "react";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { Icon } from "@/components/atoms/Icon";
import { Input } from "@/components/atoms/Input";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { formatMobileForDisplay } from "@/lib/auth/format-mobile";
import { adminTableActionsRowClass } from "@/lib/admin-action-button-styles";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminPanelSearchStatusFilters } from "@/components/molecules/admin/AdminPanelSearchStatusFilters";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { ADMIN_ACTION_NEUTRAL } from "@/lib/admin-action-button-styles";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import {
  ADMIN_MOBILE_FIXED_VIEW_CLASS,
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import {
  ADMIN_USER_DIVIDER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_PANEL_INNER_CLASS,
  ADMIN_USER_SCROLL_BODY_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import {
  useAdminParties,
  useUpdateParty,
  type AdminParty,
} from "@/hooks/queries/use-admin-parties";
import { appToast } from "@/lib/toast";
import { PartyFormPanel } from "./PartyFormPanel";

/** فیلتر وضعیت لیست طرف حساب ها */
type PartyStatusFilter = "all" | "active" | "inactive";

const PARTY_STATUS_FILTERS: readonly PartyStatusFilter[] = ["active", "inactive"];

function partyStatusFilterLabel(filter: PartyStatusFilter): string {
  if (filter === "all") return "همه";
  return filter === "active" ? "فعال" : "غیرفعال";
}

type PartiesView =
  | { mode: "list" }
  | { mode: "create" }
  | { mode: "edit"; party: AdminParty }
  | { mode: "view"; party: AdminParty };

/** ستون عملیات: فقط ویرایش و مشاهده */
const ACTIONS_CELL_WRAPPER_CLASS =
  "flex w-full items-center justify-center lg:justify-end";
// سه دکمه در یک ردیف: ستون پهن‌تر و بدون شکستن متن دکمه‌ها به خط دوم
const ACTIONS_ROW_CLASS = `${adminTableActionsRowClass(false, true, true, 3)} max-lg:flex-wrap lg:w-auto whitespace-nowrap`;
/** فشرده‌سازی دکمه‌ها فقط در موبایل — دسکتاپ اندازه استاندارد */
const ACTIONS_BUTTON_MOBILE_CLASS = "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight";

const LTR_CELL_CLASS =
  "inline-block whitespace-nowrap tabular-nums text-zinc-600 dark:text-zinc-300";

/**
 * فیلدهای فقط‌خواندنی فرم مشاهده (هم‌سبک فرم مشاهده اطلاعات کاربر):
 * - cursor-default: نشانگر ماوس به شکل متن درنمی‌آید
 * - caret-transparent: کرسر چشمک‌زن داخل فیلد دیده نمی‌شود
 * - focus:ring-0: هاله فوکوس حذف می‌شود
 */
const READONLY_FIELD_CLASS =
  "cursor-default caret-transparent select-text !bg-transparent focus:ring-0 dark:!bg-transparent";
/** آدرس در فرم مشاهده — textarea تا متن از خط اول شروع شود، نه وسط کادر */
const READONLY_TEXTAREA_CLASS =
  "w-full min-h-0 flex-1 max-h-20 resize-none overflow-y-auto rounded-xl border border-gray-200 px-4 py-2 text-sm leading-snug font-dana text-zinc-700 outline-none transition-all cursor-default select-text !bg-transparent focus:ring-0 dark:border-white/20 dark:text-white dark:!bg-transparent";
/** اندازهٔ بج وضعیت — همان بج فرم مشاهده اطلاعات کاربر */
const STATUS_BADGE_ACTION_SIZE_CLASS = "!rounded-xl !px-3 !py-2 !text-sm !leading-none";

/** شماره کارت ۱۶ رقمی به صورت ۴ رقم ۴ رقم با « - » بین آن‌ها */
function formatCardNumber(digits: string): string {
  return digits.replace(/(\d{4})(?=\d)/g, "$1 - ");
}

/** نمایش فقط خواندنی یک طرف حساب */
function PartyViewPanel({
  party,
  onBack,
  onEdit,
}: {
  party: AdminParty;
  onBack: () => void;
  onEdit: () => void;
}) {
  const { formatDate, locale } = useLocale();
  const centered = locale === "fa";
  /** ارقام بومی برای فیلدهای عددی */
  const num = (value?: string | null) =>
    value ? ensureDigitsForLocale(value, locale) : "—";
  const text = (value?: string | null) => (value?.trim() ? value : "—");
  const startDate = party.created_at ? formatDate(party.created_at) : null;
  const cardDigits = (party.bank_details?.card_number ?? "").replace(/\D/g, "");
  const ibanDigits = (party.bank_details?.iban ?? "")
    .toUpperCase()
    .replace(/^IR/, "")
    .replace(/\D/g, "");

  return (
    <div className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          مشاهده اطلاعات طرف حساب
        </h1>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={onEdit} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
            <Icon name="pencil-square" className="h-4 w-4 shrink-0" />
            <span>ویرایش</span>
          </button>
          <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
            <AdminBackIcon />
            <span>بازگشت</span>
          </button>
        </div>
      </div>
      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={ADMIN_USER_PANEL_INNER_CLASS}>
          {/* سربرگ فرم: نام طرف حساب + تاریخ شروع همکاری، بج وضعیت در سمت چپ */}
          <div
            className={`mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-3 ${ADMIN_USER_DIVIDER_CLASS}`}
          >
            <h2 className="min-w-0 font-dana-demibold text-lg text-zinc-700 dark:text-white">
              {party.name}
              {startDate && (
                <span className="text-sm font-dana font-normal text-gray-500 dark:text-gray-400">
                  {" "}
                  ( شروع همکاری:{" "}
                  <span dir="ltr" className="inline-block tabular-nums">
                    {startDate}
                  </span>
                  {" "})
                </span>
              )}
            </h2>
            <StatusBadge
              status={party.is_active === false ? "inactive" : "active"}
              className={STATUS_BADGE_ACTION_SIZE_CLASS}
            />
          </div>

          <div className={ADMIN_USER_SCROLL_BODY_CLASS}>
            {/* ردیف ۱: نام فروشگاه ۴٫۴۱fr · کد ملی، موبایل و تلفن اضطراری هر کدام ۱٫۸fr ·
                کد اقتصادی ۲٫۲fr (۱۴ رقم کامل دیده شود) */}
            <div className="grid shrink-0 grid-cols-2 items-stretch gap-2 lg:grid-cols-[4.41fr_1.8fr_2.2fr_1.8fr_1.8fr]">
              <Input
                label="نام فروشگاه"
                value={text(party.shop_name?.trim() || party.name)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="کد ملی"
                value={num(party.national_id)}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
              <Input
                label="کد اقتصادی"
                value={num(party.economic_code)}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
              <Input
                label="شماره موبایل"
                value={
                  party.mobile?.trim()
                    ? formatMobileForDisplay(party.mobile, locale)
                    : "—"
                }
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
              <Input
                label="تلفن اضطراری"
                value={
                  party.business_phone?.trim()
                    ? formatMobileForDisplay(party.business_phone, locale)
                    : "—"
                }
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
            </div>

            {/* ردیف ۲: بانک ۳fr، صاحب حساب ۳fr، کارت ۴fr، شبا ۴fr */}
            <div className="grid shrink-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_4fr_4fr]">
              <Input
                label="نام بانک"
                value={text(party.bank_details?.bank_name)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="نام صاحب حساب"
                value={text(party.bank_details?.bank_account_name)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="شماره کارت"
                value={num(formatCardNumber(cardDigits))}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
              <Input
                label="شماره شبا"
                value={ibanDigits ? `IR - ${ensureDigitsForLocale(ibanDigits, locale)}` : "—"}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
            </div>

            {/* ردیف ۳: استان ۳fr، شهر ۳fr، کد پستی ۲fr، ایمیل ۴fr */}
            <div className="grid shrink-0 grid-cols-1 items-stretch gap-2 sm:grid-cols-2 lg:grid-cols-[3fr_3fr_2fr_4fr]">
              <Input
                label="استان"
                value={text(party.province)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="شهر"
                value={text(party.city)}
                readOnly
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
              <Input
                label="کد پستی"
                value={num(party.postal_code)}
                readOnly
                dir="ltr"
                fillHeight
                contentCenter={centered}
                className={`${READONLY_FIELD_CLASS} ${centered ? "text-center" : ""}`}
                inputClassName={centered ? "text-center" : ""}
              />
              <Input
                label="ایمیل"
                value={text(party.email)}
                readOnly
                dir="ltr"
                fillHeight
                className={READONLY_FIELD_CLASS}
              />
            </div>

            {/* ردیف ۴: آدرس */}
            <div className="flex min-h-0 flex-1 flex-col gap-1">
              <label
                htmlFor="party-view-address"
                className="block shrink-0 text-sm font-dana-medium text-zinc-700 dark:text-white"
              >
                آدرس
              </label>
              <textarea
                id="party-view-address"
                readOnly
                value={text(party.address)}
                className={READONLY_TEXTAREA_CLASS}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** لیست طرف حساب ها با فرم ثبت/ویرایش و نمایش جزئیات */
export function AdminPartiesPanel() {
  const [view, setView] = useState<PartiesView>({ mode: "list" });
  const [searchQuery, setSearchQuery] = useState("");
  /** فیلتر وضعیت لیست: همه، فعال، غیرفعال */
  const [statusFilter, setStatusFilter] = useState<PartyStatusFilter>("all");
  const { locale } = useLocale();
  const { data: parties = [], isLoading } = useAdminParties();
  const update = useUpdateParty();

  const filtered = useMemo(() => {
    const byStatus = parties.filter((party) =>
      statusFilter === "all"
        ? true
        : statusFilter === "active"
          ? party.is_active !== false
          : party.is_active === false
    );
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter((party) =>
      [party.name, party.mobile, party.national_id, party.economic_code, party.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [parties, searchQuery, statusFilter]);

  /** فعال/غیرفعال کردن از ستون عملیات — نام در PATCH اجباری است */
  const toggleActive = useCallback(
    (party: AdminParty) =>
      update.mutate(
        { id: party.id, name: party.name, is_active: party.is_active === false },
        { onError: (error) => appToast.error(error.message) }
      ),
    [update]
  );

  const columns: DataTableColumn<AdminParty>[] = useMemo(
    () => [
      {
        key: "name",
        header: "نام طرف حساب",
        align: "start",
        className: "max-lg:min-w-0 max-lg:overflow-hidden",
        render: (row) => (
          <button
            type="button"
            onClick={() => setView({ mode: "view", party: row })}
            className="block min-w-0 max-w-full truncate whitespace-nowrap text-start text-orange-300 hover:underline"
            title={row.name}
          >
            {row.name}
          </button>
        ),
      },
      {
        key: "mobile",
        header: "شماره موبایل",
        align: "center",
        className:
          "hidden lg:table-cell lg:w-[7rem] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:px-3 lg:text-center",
        render: (row) => (
          // موبایل گروه‌بندی‌شده (۴-۳-۴) و با ارقام بومی زبان
          <span dir="ltr" className={LTR_CELL_CLASS}>
            {row.mobile ? formatMobileForDisplay(row.mobile, locale) : "—"}
          </span>
        ),
      },
      {
        key: "national_id",
        header: "کد ملی",
        align: "center",
        className:
          "hidden lg:table-cell lg:w-[5.25rem] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:px-3 lg:text-center",
        render: (row) => (
          <span dir="ltr" className={LTR_CELL_CLASS}>
            {row.national_id ? ensureDigitsForLocale(row.national_id, locale) : "—"}
          </span>
        ),
      },
      {
        key: "economic_code",
        header: "کد اقتصادی",
        align: "center",
        className:
          "hidden lg:table-cell lg:w-[9rem] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:px-4 lg:text-center",
        render: (row) => (
          <span dir="ltr" className={LTR_CELL_CLASS}>
            {row.economic_code ? ensureDigitsForLocale(row.economic_code, locale) : "—"}
          </span>
        ),
      },
      {
        key: "status",
        header: "وضعیت",
        align: "center",
        className: "hidden lg:table-cell lg:w-[5.5rem] lg:px-4 lg:text-center",
        render: (row) => (
          <StatusBadge
            status={row.is_active === false ? "inactive" : "active"}
            label={row.is_active === false ? "غیرفعال" : "فعال"}
          />
        ),
      },
      {
        key: "actions",
        header: "عملیات",
        align: "center",
        className: "max-lg:w-[40%] max-lg:min-w-0 max-lg:px-1 lg:w-[16.5rem] lg:whitespace-nowrap",
        render: (row) => (
          // دسکتاپ: دکمه‌ها با عرض خودشان به لبهٔ انتهایی می‌چسبند تا پدینگ ۲۰px
          // ستون عملیات همان فاصلهٔ دیده‌شده تا بوردر باشد؛ هدر «عملیات» وسط‌چین می‌ماند.
          <div className={ACTIONS_CELL_WRAPPER_CLASS}>
            <div className={ACTIONS_ROW_CLASS}>
              <button
                type="button"
                onClick={() => setView({ mode: "edit", party: row })}
                className={`${ADMIN_ACTION_NEUTRAL} ${ACTIONS_BUTTON_MOBILE_CLASS}`}
              >
                ویرایش
              </button>
              <button
                type="button"
                onClick={() => setView({ mode: "view", party: row })}
                className={`${ADMIN_ACTION_NEUTRAL} ${ACTIONS_BUTTON_MOBILE_CLASS}`}
              >
                مشاهده
              </button>
              <button
                type="button"
                disabled={update.isPending}
                onClick={() => toggleActive(row)}
                className={`${ADMIN_ACTION_NEUTRAL} ${ACTIONS_BUTTON_MOBILE_CLASS} min-w-[4.75rem] disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {row.is_active === false ? "فعال" : "غیرفعال"}
              </button>
            </div>
          </div>
        ),
      },
    ],
    [locale, toggleActive, update.isPending]
  );

  if (view.mode === "create" || view.mode === "edit") {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <PartyFormPanel
          party={view.mode === "edit" ? view.party : null}
          extended
          onClose={() => setView({ mode: "list" })}
          onSaved={() => setView({ mode: "list" })}
        />
      </div>
    );
  }

  if (view.mode === "view") {
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <PartyViewPanel
          party={view.party}
          onBack={() => setView({ mode: "list" })}
          onEdit={() => setView({ mode: "edit", party: view.party })}
        />
      </div>
    );
  }

  if (isLoading) {
    return <AdminPanelLoading />;
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          طرف حساب ها
        </h2>
        <button
          type="button"
          onClick={() => setView({ mode: "create" })}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>طرف حساب جدید</span>
        </button>
      </div>
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="جستجوی نام، موبایل یا کد ملی طرف حساب"
          trailing={
            <AdminPanelSearchStatusFilters
              filters={PARTY_STATUS_FILTERS}
              value={statusFilter}
              onChange={(filter) =>
                setStatusFilter(filter === statusFilter ? "all" : filter)
              }
              getLabel={partyStatusFilterLabel}
              ariaLabel="فیلتر وضعیت طرف حساب ها"
            />
          }
        />
      </div>
      <AdminListWithScrollbarRail
        contentKey={`parties-${searchQuery}-${filtered.length}`}
        snapOnMobile
      >
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="طرف حسابی ثبت نشده است."
          wrapperClassName="rounded-none border-0"
          scrollable={false}
          stickyHeader
          tableClassName="min-w-0 w-full lg:table-fixed max-lg:table-fixed"
        />
      </AdminListWithScrollbarRail>
    </div>
  );
}
