"use client";

import { Fragment, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-toastify";
import Link from "next/link";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { useLocale } from "@/components/providers/LocaleProvider";
import { AdminShippingWarehousesSection } from "@/components/organisms/admin/AdminShippingWarehousesSection";
import {
  shippingMethodName,
  useAdminShippingMethods,
  useAdminShippingTariffs,
  useDeleteShippingMethod,
  useDeleteShippingTariff,
  useUpdateShippingMethod,
  type AdminShippingMethod,
  type AdminShippingTariff,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS } from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { toApiError } from "@/lib/api/client";
import {
  ensureDigitsForLocale,
  formatAmountDigits,
  normalizeAmountDigits,
} from "@/lib/i18n/format";

/** تب‌های صفحهٔ ارسال: روش‌ها + تعرفه‌ها + انبارهای پلتفرم + انبارهای فروشندگان */
type ShippingTab = "methods" | "tariffs" | "warehouses";

/** استایل تب‌ها هم‌رنگ تب‌های فرم محصول است */
const TAB_CLASS = "min-w-0 flex-[1_1_auto] cursor-pointer overflow-hidden text-ellipsis whitespace-nowrap rounded-xl px-2 py-1.5 text-center text-xs font-dana-medium transition-all lg:text-sm";
const TAB_ACTIVE_CLASS = "bg-orange-300 text-zinc-800 dark:text-zinc-900";
const TAB_IDLE_CLASS = "bg-gray-100 text-gray-500 dark:bg-zinc-800 dark:text-gray-400";

/** تب‌های صفحه — ترتیب نمایش روش‌ها، تعرفه‌ها و انبارها (پلتفرم + فروشندگان) */
const SHIPPING_TABS: { id: ShippingTab; labelKey: string }[] = [
  { id: "methods", labelKey: "admin.shipping.tabMethods" },
  { id: "tariffs", labelKey: "admin.shipping.tabRoutes" },
  { id: "warehouses", labelKey: "admin.shipping.tabWarehouses" },
];

/** جداکنندهٔ عمودی بین تب‌ها — همان کلاس تب‌های فرم ایجاد محصول */
const TAB_SEPARATOR = () => (
  <span className="h-4 w-px shrink-0 self-center bg-gray-200 dark:bg-white/10" aria-hidden />
);

/** دکمهٔ «افزودن» بالای فهرست — همان استایل دکمهٔ «محصول جدید» در فهرست محصولات */
const ACTION_LINK_CLASS = `${ADMIN_SECONDARY_ACTION_CLASS} max-lg:gap-1 max-lg:px-2 max-lg:py-1.5 max-lg:text-xs`;

/**
 * صفحهٔ «روش‌ها و مسیرهای ارسال» — فهرست + تب، هم‌چیدمان با فرم ثبت محصول:
 * نوار جستجو در بالا، چهار تب با جداکنندهٔ عمودی (مثل تب‌های فرم ایجاد محصول)
 * و دکمهٔ «افزودن» مخصوص تب فعال.
 *
 * فرم‌های ایجاد/ویرایش صفحهٔ جدا دارند (`methods/new`، `routes/{id}/edit`) تا
 * همان زبان بصری فرم محصول را داشته باشند.
 */
export function AdminShippingRoutesPanel() {
  const { t } = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");
  // پارامترهای قدیمی تب‌های انبار (origins/suppliers) هم به تب واحد انبارها می‌رسند
  const [tab, setTab] = useState<ShippingTab>(
    paramTab === "tariffs"
      ? "tariffs"
      : paramTab === "warehouses" || paramTab === "origins" || paramTab === "suppliers"
        ? "warehouses"
        : "methods"
  );
  const [search, setSearch] = useState("");
  // با هر کلیک روی «افزودن انبار» هدر، فرم ایجاد انبار در تب انبارها باز می‌شود
  const [warehouseAddToken, setWarehouseAddToken] = useState(0);
  // فرم انبار باز است؟ دکمه بازگشت کنار «افزودن انبار» نمایش داده می شود
  const [warehouseFormOpen, setWarehouseFormOpen] = useState(false);
  // افزایش این توکن فرم انبار را از همین هدر می بندد
  const [warehouseCloseToken, setWarehouseCloseToken] = useState(0);
  // ریشه همین کارت بوردر دار: نقشه انبار داخل همین ریشه رندر می شود تا کل فضای
  // داخل بوردر را بگیرد (عنوان، سرچ، تب ها و فهرست زیرش پنهان شوند)
  const panelRef = useRef<HTMLDivElement | null>(null);
  const returnTo = searchParams.get("returnTo");

  // تب را در آدرس نگه می‌داریم تا رفرش/بازگشت از فرم همان تب را باز کند
  function selectTab(next: ShippingTab) {
    setTab(next);
    // عبارت جستجو به تب دیگر منتقل نمی‌شود؛ هر تب فهرست خودش را دارد
    setSearch("");
    const query = new URLSearchParams({ tab: next });
    if (returnTo) query.set("returnTo", returnTo);
    router.replace(`/admin/shipping-routes?${query.toString()}`, { scroll: false });
  }

  const backQuery = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : "";

  return (
    <div
      ref={panelRef}
      className={`relative ${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.shipping.title")}
          </h2>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            {t("admin.shipping.subtitle")}
          </p>
        </div>
        {/* دکمهٔ «افزودن» روبه‌روی عنوان؛ بازگشت در گوشهٔ چپ و «روش ارسال جدید» سمت راست آن (چیدمان RTL) */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {tab === "methods" && (
            <Link href={`/admin/shipping-routes/methods/new${backQuery}`} className={ACTION_LINK_CLASS}>
              <Icon name="plus" className="h-4 w-4 shrink-0" />
              <span>{t("admin.shipping.newMethod")}</span>
            </Link>
          )}
          {tab === "tariffs" && (
            <Link href={`/admin/shipping-routes/tariffs/new${backQuery}`} className={ACTION_LINK_CLASS}>
              <Icon name="plus" className="h-4 w-4 shrink-0" />
              <span>{t("admin.shipping.newRoute")}</span>
            </Link>
          )}
          {/* فرم انبار باز است؟ فقط «بازگشت»؛ وگرنه فقط «افزودن انبار» */}
          {tab === "warehouses" && !warehouseFormOpen && (
            <button
              type="button"
              onClick={() => setWarehouseAddToken((token) => token + 1)}
              className={ACTION_LINK_CLASS}
            >
              <Icon name="plus" className="h-4 w-4 shrink-0" />
              <span>{t("admin.shipping.warehouseAdd")}</span>
            </button>
          )}
          {/* در RTL بعد از «افزودن انبار» می آید، یعنی سمت چپ آن */}
          {tab === "warehouses" && warehouseFormOpen && (
            <button
              type="button"
              onClick={() => setWarehouseCloseToken((token) => token + 1)}
              className={ADMIN_SECONDARY_ACTION_CLASS}
            >
              <AdminBackIcon />
              <span>{t("common.back")}</span>
            </button>
          )}
          {returnTo && (
            <button
              type="button"
              onClick={() => router.push(returnTo)}
              className={ADMIN_SECONDARY_ACTION_CLASS}
            >
              {t("admin.shipping.backToProduct")}
            </button>
          )}
        </div>
      </div>

      {/* یک نوار سرچ برای همهٔ تب‌ها — هر تب فهرست خودش را فیلتر می‌کند */}
      <div className="shrink-0">
        <AdminPanelSearchBar
          value={search}
          onChange={setSearch}
          placeholder={
            tab === "methods"
              ? t("admin.shipping.searchMethodsPlaceholder")
              : tab === "tariffs"
                ? t("admin.shipping.searchRoutesPlaceholder")
                : t("admin.shipping.searchWarehousesPlaceholder")
          }
        />
      </div>

      <div className="flex shrink-0 items-stretch gap-1.5" role="tablist">
        {SHIPPING_TABS.map((item, idx) => (
          <Fragment key={item.id}>
            {/* جداکنندهٔ بین تب‌ها — عیناً مثل تب‌های فرم ایجاد محصول */}
            {idx > 0 && <TAB_SEPARATOR />}
            <button
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => selectTab(item.id)}
              className={`${TAB_CLASS} ${tab === item.id ? TAB_ACTIVE_CLASS : TAB_IDLE_CLASS}`}
            >
              {t(item.labelKey)}
            </button>
          </Fragment>
        ))}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === "methods" && <ShippingMethodsList search={search} backQuery={backQuery} />}
        {tab === "tariffs" && <ShippingTariffsList search={search} backQuery={backQuery} />}
        {tab === "warehouses" && (
          <AdminShippingWarehousesSection
            embedded
            search={search}
            addToken={warehouseAddToken}
            closeToken={warehouseCloseToken}
            onFormOpenChange={setWarehouseFormOpen}
            overlayHostRef={panelRef}
          />
        )}
      </div>
    </div>
  );
}

/** فهرست روش‌های ارسال — جستجو روی عنوان هر سه زبان و کد */
function ShippingMethodsList({ search, backQuery }: { search: string; backQuery: string }) {
  const { t, locale } = useLocale();
  // بلندترین متن دکمهٔ تغییر وضعیت: با تغییر وضعیت متن دکمه عوض می‌شود ولی عرضش
  // نباید تغییر کند؛ این متن فقط برای رزرو عرض به دکمه داده می‌شود
  const toggleActionReserveLabel =
    t("admin.shipping.activateAction").length >= t("admin.shipping.deactivateAction").length
      ? t("admin.shipping.activateAction")
      : t("admin.shipping.deactivateAction");
  const router = useRouter();
  const { data, isLoading, isError, refetch } = useAdminShippingMethods();
  const methods = useMemo(() => data?.methods ?? [], [data]);
  const remove = useDeleteShippingMethod();
  const update = useUpdateShippingMethod();
  // شناسهٔ روشی که درخواست تغییر وضعیتش در جریان است — فقط همان ردیف قفل می‌شود
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return methods;
    return methods.filter((method) =>
      [method.fa?.name, method.en?.name, method.ar?.name, method.code, method.type_label]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [methods, search]);

  async function handleToggleActive(method: AdminShippingMethod) {
    if (togglingId !== null) return;
    setTogglingId(method.id);
    try {
      // فیلدهای اجباری (type و fa.name) هم فرستاده می‌شوند تا PATCH کامل باشد
      await update.mutateAsync({
        id: method.id,
        body: {
          code: method.code,
          type: method.type ?? "",
          base_cost: method.base_cost,
          max_weight: method.max_weight,
          is_active: !method.is_active,
          fa: { name: method.fa?.name ?? "", description: method.fa?.description ?? null },
          en: { name: method.en?.name ?? null, description: method.en?.description ?? null },
          ar: { name: method.ar?.name ?? null, description: method.ar?.description ?? null },
        },
      });
      toast.success(
        method.is_active ? t("admin.shipping.deactivated") : t("admin.shipping.activated")
      );
    } catch (err) {
      toast.error(toApiError(err).message);
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(method: AdminShippingMethod) {
    const question = t("admin.shipping.confirmDelete", { name: shippingMethodName(method) });
    if (!window.confirm(question)) return;

    try {
      await remove.mutateAsync({ id: method.id });
      toast.success(t("admin.shipping.deleted"));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  if (isLoading) return <AdminLoadingState className="flex-1" />;

  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.shipping.loadError")}</p>
        <button type="button" onClick={() => refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
          {t("admin.shipping.retry")}
        </button>
      </div>
    );
  }

  const columns = [
    {
      key: "name",
      header: t("admin.shipping.columnName"),
      align: "start" as const,
      className: "whitespace-nowrap",
      render: (method: AdminShippingMethod) => (
        <span className="font-dana-medium text-zinc-700 dark:text-white">
          {shippingMethodName(method)}
        </span>
      ),
    },
    {
      key: "base_cost",
      header: t("admin.shipping.columnBaseCost"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (method: AdminShippingMethod) => (
        <span className="tabular-nums">{formatAmountDigits(method.base_cost, locale)}</span>
      ),
    },
    {
      key: "max_weight",
      header: t("admin.shipping.columnMaxWeight"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (method: AdminShippingMethod) => (
        <span className="tabular-nums">
          {method.max_weight === null ? "—" : ensureDigitsForLocale(String(method.max_weight), locale)}
        </span>
      ),
    },
    {
      key: "tariffs_count",
      header: t("admin.shipping.columnRoutes"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (method: AdminShippingMethod) => (
        <span className="tabular-nums">{ensureDigitsForLocale(String(method.tariffs_count), locale)}</span>
      ),
    },
    {
      key: "is_active",
      header: t("admin.shipping.columnStatus"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (method: AdminShippingMethod) => (
        <StatusBadge
          status={method.is_active ? "active" : "inactive"}
          label={method.is_active ? t("admin.shipping.active") : t("admin.shipping.inactive")}
        />
      ),
    },
    {
      key: "actions",
      header: t("admin.shipping.columnActions"),
      align: "center" as const,
      // عرض صریح و min-width: بدون آن DataTable ستون عملیات را ۲۸٪ عرض جدول
      // می‌بندد و دکمه‌ها بیرون می‌زنند. پدینگ پیش‌فرض سلول (۲۰px) دست نمی‌خورد
      // و عرض ستون به همان اندازه بزرگ‌تر است تا دکمه‌ها کوچک نشوند.
      className: "w-[16rem] min-w-[16rem]",
      render: (method: AdminShippingMethod) => (
        <div className="flex w-full min-w-0 justify-center">
          <AdminCatalogTableActions
            isEditing={false}
            onSave={() => {}}
            onCancel={() => {}}
            onEdit={() => router.push(`/admin/shipping-routes/methods/${method.id}/edit${backQuery}`)}
            onDelete={() => void handleDelete(method)}
            extraActions={[
              {
                // روش فعال «غیر فعال» و روش غیرفعال «فعال» را نشان می‌دهد
                label: method.is_active
                  ? t("admin.shipping.deactivateAction")
                  : t("admin.shipping.activateAction"),
                variant: method.is_active ? "warning" : "success",
                reserveLabel: toggleActionReserveLabel,
                disabled: togglingId === method.id,
                onClick: () => void handleToggleActive(method),
              },
            ]}
            stopRowClick
            compactMobile
            nowrap
          />
        </div>
      ),
    },
  ];

  // حتی وقتی لیست خالی است جدول و هدرش می‌مانند تا قاب/اسکرول بیرونی همیشه باشد
  return (
    <AdminListWithScrollbarRail
      contentKey={`${search}-${filtered.length}`}
      scrollableX
      snapOnMobile
    >
      {/* ستون‌ها یک‌خطی‌اند؛ در عرض کمتر از جدول، اسکرول افقی جای شکستن متن */}
      <DataTable
        columns={columns}
        data={filtered}
        dir="rtl"
        scrollable={false}
        stickyHeader
        keepHeaderWhenEmpty
        emptyMessage={search.trim() ? t("common.noData") : t("admin.shipping.empty")}
        fillHeightWhenEmpty
        wrapperClassName="rounded-none border-0"
        tableClassName="min-w-full"
      />
    </AdminListWithScrollbarRail>
  );
}

/** فهرست پله‌های «کارت تعرفهٔ مسافتی» — جستجو روی روش، تأمین‌کننده و بازهٔ فاصله */
function ShippingTariffsList({ search, backQuery }: { search: string; backQuery: string }) {
  const { t, locale } = useLocale();
  // هدر ستون مبلغ: واحد پول در خط دوم و ریز، تا عرض ستون برای جا شدن همه
  // ستون ها بالا نرود.
  const moneyHeader = (key: string) => (
    <span className="flex flex-col items-center leading-tight">
      <span>{t(key)}</span>
      <span className="text-[10px] font-normal text-gray-400 dark:text-gray-500">{t("common.toman")}</span>
    </span>
  );
  const router = useRouter();
  const { data: tariffs = [], isLoading, isError, refetch } = useAdminShippingTariffs();
  const remove = useDeleteShippingTariff();

  const filtered = useMemo(() => {
    // ارقام فارسی/عربی جستجو نرمال می‌شود تا جستجوی «۱۲۰۰۰۰» قیمت لاتین را هم پیدا کند
    const term = normalizeAmountDigits(search.trim().toLowerCase());
    if (!term) return tariffs;
    return tariffs.filter((tariff) =>
      [
        tariff.shipping_method_name,
        tariff.band_label,
        String(tariff.min_km),
        String(tariff.max_km ?? ""),
        String(tariff.base_price),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term))
    );
  }, [tariffs, search]);

  async function handleDelete(tariff: AdminShippingTariff) {
    if (!window.confirm(t("admin.shipping.confirmDeleteRoute"))) return;
    try {
      await remove.mutateAsync(tariff.id);
      toast.success(t("admin.shipping.routeDeleted"));
    } catch (err) {
      toast.error(toApiError(err).message);
    }
  }

  if (isLoading) return <AdminLoadingState className="flex-1" />;
  if (isError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("admin.shipping.routeLoadError")}</p>
        <button type="button" onClick={() => refetch()} className={ADMIN_SECONDARY_ACTION_CLASS}>
          {t("admin.shipping.retry")}
        </button>
      </div>
    );
  }

  const columns = [
    {
      key: "method",
      header: t("admin.shipping.colMethod"),
      align: "start" as const,
      className: "whitespace-nowrap",
      render: (tariff: AdminShippingTariff) => tariff.shipping_method_name ?? "—",
    },
    {
      key: "band",
      header: t("admin.shipping.colBand"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (tariff: AdminShippingTariff) => ensureDigitsForLocale(tariff.band_label, locale),
    },
    {
      key: "base_price",
      header: moneyHeader("admin.shipping.colBasePrice"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (tariff: AdminShippingTariff) => (
        <span className="tabular-nums">{formatAmountDigits(tariff.base_price, locale)}</span>
      ),
    },
    {
      key: "per_km",
      header: moneyHeader("admin.shipping.colPerKm"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (tariff: AdminShippingTariff) => (
        <span className="tabular-nums">{formatAmountDigits(tariff.price_per_km, locale)}</span>
      ),
    },
    {
      key: "per_kg",
      header: moneyHeader("admin.shipping.colPerKg"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (tariff: AdminShippingTariff) => (
        <span className="tabular-nums">{formatAmountDigits(tariff.price_per_kg, locale)}</span>
      ),
    },
    {
      key: "per_ton",
      header: moneyHeader("admin.shipping.colPerTon"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (tariff: AdminShippingTariff) => (
        <span className="tabular-nums">{formatAmountDigits(tariff.price_per_ton, locale)}</span>
      ),
    },
    {
      key: "min_charge",
      header: moneyHeader("admin.shipping.colMinCharge"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (tariff: AdminShippingTariff) => (
        <span className="tabular-nums">{formatAmountDigits(tariff.min_charge, locale)}</span>
      ),
    },
    {
      key: "days",
      header: t("admin.shipping.colDays"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (tariff: AdminShippingTariff) => (
        <span className="tabular-nums">
          {tariff.estimated_days === null
            ? "—"
            : ensureDigitsForLocale(String(tariff.estimated_days), locale)}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("admin.shipping.columnActions"),
      align: "center" as const,
      // دسکتاپ: عرض ستون به اندازهٔ محتوای خودش (۱٪ + nowrap)؛ لبهٔ دکمه‌ها با
      // پدینگ ۲۰px سلول از رینگ فاصله می‌گیرد و فضای آزاد بین سایر ستون‌ها
      // پخش می‌شود. بدون عرض صریح، DataTable ستون را ۲۸٪ می‌بندد.
      className: "max-lg:w-[11rem] max-lg:min-w-[11rem] lg:w-[1%] lg:whitespace-nowrap",
      render: (tariff: AdminShippingTariff) => (
        <div className="flex w-full min-w-0 justify-center">
          <AdminCatalogTableActions
            isEditing={false}
            onSave={() => {}}
            onCancel={() => {}}
            onEdit={() => router.push(`/admin/shipping-routes/tariffs/${tariff.id}/edit${backQuery}`)}
            onDelete={() => void handleDelete(tariff)}
            stopRowClick
            compactMobile
            nowrap
          />
        </div>
      ),
    },
  ];

  return (
    <AdminListWithScrollbarRail
      contentKey={`${search}-${filtered.length}`}
      scrollableX
      snapOnMobile
    >
      <DataTable
        columns={columns}
        data={filtered}
        dir="rtl"
        scrollable={false}
        stickyHeader
        keepHeaderWhenEmpty
        emptyMessage={search.trim() ? t("common.noData") : t("admin.shipping.routeEmpty")}
        fillHeightWhenEmpty
        wrapperClassName="rounded-none border-0"
        tableClassName="min-w-full admin-shipping-tariffs-table"
      />
    </AdminListWithScrollbarRail>
  );
}
