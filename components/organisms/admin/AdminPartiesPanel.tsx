"use client";

import { useMemo, useState } from "react";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { Icon } from "@/components/atoms/Icon";
import { useLocale } from "@/components/providers/LocaleProvider";
import { ensureDigitsForLocale } from "@/lib/i18n/format";
import { phoneDisplayValue } from "@/lib/phone-input-display";
import { adminTableActionsRowClass } from "@/lib/admin-action-button-styles";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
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
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import { useAdminParties, type AdminParty } from "@/hooks/queries/use-admin-parties";
import { PartyFormPanel } from "./PartyFormPanel";

type PartiesView =
  | { mode: "list" }
  | { mode: "create" }
  | { mode: "edit"; party: AdminParty }
  | { mode: "view"; party: AdminParty };

/** ستون عملیات: فقط ویرایش و مشاهده */
const ACTIONS_CELL_WRAPPER_CLASS =
  "flex w-full items-center justify-center lg:justify-end";
const ACTIONS_ROW_CLASS = `${adminTableActionsRowClass(false, true)} max-lg:flex-wrap lg:w-auto`;
/** فشرده‌سازی دکمه‌ها فقط در موبایل — دسکتاپ اندازه استاندارد */
const ACTIONS_BUTTON_MOBILE_CLASS = "max-lg:px-1.5 max-lg:py-1 max-lg:text-[11px] max-lg:leading-tight";

const LTR_CELL_CLASS =
  "inline-block whitespace-nowrap tabular-nums text-zinc-600 dark:text-zinc-300";

/** نمایش فقط خواندنی یک طرف حساب */
function PartyViewPanel({ party, onBack }: { party: AdminParty; onBack: () => void }) {
  const { locale } = useLocale();
  /** ارقام بومی برای فیلدهای عددی */
  const num = (value?: string | null) =>
    value ? ensureDigitsForLocale(value, locale) : "—";
  const rows: { label: string; value: string; ltr?: boolean }[] = [
    { label: "نام طرف حساب", value: party.name || "—" },
    {
      label: "شماره موبایل",
      value: party.mobile ? phoneDisplayValue(party.mobile, locale) : "—",
      ltr: true,
    },
    { label: "تلفن ثابت", value: num(party.business_phone), ltr: true },
    { label: "کد ملی", value: num(party.national_id), ltr: true },
    { label: "کد اقتصادی", value: num(party.economic_code), ltr: true },
    {
      label: "استان / شهر",
      value: [party.province, party.city].filter(Boolean).join(" / ") || "—",
    },
    { label: "آدرس", value: party.address || "—" },
    { label: "بانک", value: party.bank_details?.bank_name || "—" },
    { label: "نام صاحب حساب", value: party.bank_details?.bank_account_name || "—" },
    { label: "شماره کارت", value: num(party.bank_details?.card_number), ltr: true },
    { label: "شماره شبا", value: num(party.bank_details?.iban), ltr: true },
    { label: "وضعیت", value: party.is_active === false ? "غیرفعال" : "فعال" },
  ];

  return (
    <div className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
          جزئیات طرف حساب
        </h1>
        <button type="button" onClick={onBack} className={ADMIN_USER_SECONDARY_ACTION_CLASS}>
          <AdminBackIcon />
          <span>بازگشت</span>
        </button>
      </div>
      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-1 sm:grid-cols-2">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-start justify-between gap-3 border-b border-gray-100 py-2 text-sm dark:border-white/10"
              >
                <dt className="shrink-0 text-zinc-500 dark:text-zinc-400">{row.label}</dt>
                <dd
                  dir={row.ltr ? "ltr" : "rtl"}
                  className="min-w-0 break-words text-zinc-700 dark:text-white"
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}

/** لیست طرف حساب ها با فرم ثبت/ویرایش و نمایش جزئیات */
export function AdminPartiesPanel() {
  const [view, setView] = useState<PartiesView>({ mode: "list" });
  const [searchQuery, setSearchQuery] = useState("");
  const { locale } = useLocale();
  const { data: parties = [], isLoading } = useAdminParties();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return parties;
    return parties.filter((party) =>
      [party.name, party.mobile, party.national_id, party.economic_code, party.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [parties, searchQuery]);

  const columns: DataTableColumn<AdminParty>[] = useMemo(
    () => [
      {
        key: "name",
        header: "نام طرف حساب",
        align: "start",
        className: "max-lg:min-w-0 max-lg:overflow-hidden lg:w-[24%]",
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
          "hidden lg:table-cell lg:w-[13%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:text-center",
        render: (row) => (
          <span dir="ltr" className={LTR_CELL_CLASS}>
            {row.mobile ? ensureDigitsForLocale(row.mobile, locale) : "—"}
          </span>
        ),
      },
      {
        key: "national_id",
        header: "کد ملی",
        align: "center",
        className:
          "hidden lg:table-cell lg:w-[12%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:text-center",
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
          "hidden lg:table-cell lg:w-[14%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap lg:text-center",
        render: (row) => (
          <span dir="ltr" className={LTR_CELL_CLASS}>
            {row.economic_code ? ensureDigitsForLocale(row.economic_code, locale) : "—"}
          </span>
        ),
      },
      {
        key: "city",
        header: "شهر",
        align: "start",
        className:
          "hidden lg:table-cell lg:w-[12%] lg:min-w-0 lg:overflow-hidden lg:whitespace-nowrap",
        render: (row) => (
          <span className="block min-w-0 truncate whitespace-nowrap" title={row.city ?? undefined}>
            {row.city || "—"}
          </span>
        ),
      },
      {
        key: "status",
        header: "وضعیت",
        align: "center",
        className: "max-lg:w-[22%] max-lg:whitespace-nowrap lg:w-[10%]",
        render: (row) => (
          <StatusBadge
            status={row.is_active === false ? "inactive" : "active"}
            label={row.is_active === false ? "غیرفعال" : "فعال"}
            className="max-w-full truncate whitespace-nowrap"
          />
        ),
      },
      {
        key: "actions",
        header: "عملیات",
        align: "center",
        className: "max-lg:w-[40%] max-lg:min-w-0 max-lg:px-1 lg:w-[15rem] lg:whitespace-nowrap",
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
            </div>
          </div>
        ),
      },
    ],
    [locale]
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
        <PartyViewPanel party={view.party} onBack={() => setView({ mode: "list" })} />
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
