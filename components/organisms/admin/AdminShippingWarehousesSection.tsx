"use client";

import { useEffect, useMemo, useState, type FormEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { toast } from "react-toastify";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { AdminProductShippingMapOverlay } from "./AdminProductShippingMapOverlay";
import { DataTable, type DataTableColumn } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminShippingWarehouses,
  useDeleteAdminWarehouse,
  useSaveAdminWarehouse,
  type AdminSupplierWarehouseOverview,
  type AdminWarehouseRow,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import {
  ensureDigitsForLocale,
  normalizeAmountDigits,
  sanitizeNumericInput,
} from "@/lib/i18n/format";
import {
  getShippingMapZoneCenter,
  getShippingMapZoneRadiusMeters,
} from "@/lib/admin-shipping-map-zone";
import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";

/**
 * «انبارها» در پنل ادمین - تنها تب انبار (پلتفرم و فروشندگان با هم).
 *
 * تصمیم محصول: شهر انبار فروشندگان را خود فروشنده در پنل خودش ثبت می کند و
 * ادمین فقط انبار «فروشگاه شهر ساختمانی» (انبار پلتفرم، supplier_id = null)
 * را با شهر، مختصات و شعاع پیک تنظیم می کند. انبارهای فروشندگان در همین جدول
 * فقط خواندنی اند، ولی مختصات/شعاع/محدوده شان روی نقشه دیده می شود.
 *
 * دکمه «افزودن انبار» در هدر صفحه (AdminShippingRoutesPanel) کنار عنوان است،
 * مثل «تعرفه جدید» در تب تعرفه های مسافتی؛ با هر کلیک یک addToken جدید
 * می آید و فرم ایجاد همین جا باز می شود.
 */

type PlatformForm = {
  id: number | null;
  name: string;
  cityId: number | null;
  address: string;
  lat: string;
  lng: string;
  radius: string;
  /** محدوده دقیق رسم شده روی نقشه (چندضلعی یا دایره) - از شعاع دقیق تر است */
  zone: AdminProductShippingMapZone | null;
  isDefault: boolean;
};

const EMPTY_FORM: PlatformForm = {
  id: null,
  name: "",
  cityId: null,
  address: "",
  lat: "",
  lng: "",
  radius: "",
  zone: null,
  isDefault: true,
};

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

/** یک ردیف واحد جدول: انبار پلتفرم، انبار فروشنده یا فروشنده بدون انبار */
interface WarehouseListRow {
  id: string;
  /** نام مالک انبار (فروشگاه شهر ساختمانی یا نام فروشنده) */
  ownerName: string;
  /** فقط انبارهای پلتفرم در این پنل قابل ویرایش/حذف اند */
  platformWarehouse: AdminWarehouseRow | null;
  name: string | null;
  cityName: string | null;
  latitude: number | null;
  longitude: number | null;
  radiusKm: number | null;
  zone: AdminProductShippingMapZone | null;
  hasCoords: boolean;
  isDefault: boolean;
  ready: boolean;
}

/** نقشه فقط خواندنی: موقعیت/محدوده یک انبار */
interface MapViewState {
  center: { lat: number; lng: number } | null;
  point: { lat: number; lng: number } | null;
  zone: AdminProductShippingMapZone | null;
}

export function AdminShippingWarehousesSection({
  embedded = false,
  search = "",
  addToken = 0,
  closeToken = 0,
  onFormOpenChange,
  overlayHostRef,
}: {
  embedded?: boolean;
  search?: string;
  addToken?: number;
  /** تغییر مقدار فرم را می بندد (دکمه بازگشت در هدر پنل) */
  closeToken?: number;
  /** باز/بسته شدن فرم را به والد گزارش می کند تا دکمه بازگشت آنجا نمایش داده شود */
  onFormOpenChange?: (open: boolean) => void;
  /** ریشه پنل: نقشه داخل همین ریشه رندر می شود تا کل فضای داخل بوردر را بگیرد */
  overlayHostRef?: RefObject<HTMLElement | null>;
} = {}) {
  const { t, locale } = useLocale();
  const { data, isLoading, isError, refetch } = useAdminShippingWarehouses();
  const saveWarehouse = useSaveAdminWarehouse();
  const deleteWarehouse = useDeleteAdminWarehouse();

  const [form, setForm] = useState<PlatformForm | null>(null);
  const [formError, setFormError] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [mapView, setMapView] = useState<MapViewState | null>(null);
  const [mapPortalHost, setMapPortalHost] = useState<HTMLElement | null>(null);
  // توکن دکمه هدر: تغییرش (همان رندر، بدون افکت) فرم ایجاد را باز می کند
  const [handledAddToken, setHandledAddToken] = useState(addToken);
  if (addToken !== handledAddToken) {
    setHandledAddToken(addToken);
    setFormError("");
    setMapOpen(false);
    setMapView(null);
    setForm(EMPTY_FORM);
  }
  // بازگشت از هدر پنل: همان الگوی addToken برای بستن فرم
  const [handledCloseToken, setHandledCloseToken] = useState(closeToken);
  if (closeToken !== handledCloseToken) {
    setHandledCloseToken(closeToken);
    setFormError("");
    setMapOpen(false);
    setMapView(null);
    setForm(null);
  }
  // والد با این گزارش دکمه بازگشت را کنار «افزودن انبار» نشان می دهد
  useEffect(() => {
    onFormOpenChange?.(form !== null);
  }, [form, onFormOpenChange]);

  const platform = data?.platform ?? [];
  const suppliers = data?.suppliers ?? [];

  // محدوده/مرکز اولیه نقشه از مختصات و شعاع فعلی فرم؛ با هویت پایدار (useMemo)
  // تا هر رندر دوباره نقشه را نسازد.
  const mapStart = useMemo(() => {
    if (!form) return null;
    const lat = Number(form.lat);
    const lng = Number(form.lng);
    const hasCoords =
      form.lat.trim() !== "" && form.lng.trim() !== "" &&
      Number.isFinite(lat) && Number.isFinite(lng);
    const point = hasCoords ? { lat, lng } : null;
    const radiusKm = Number(form.radius);
    // محدوده ذخیره شده همان شکل قبلی (چندضلعی/دایره) را برمی گرداند؛ فقط اگر نبود
    // از شعاع، دایره ساخته می شود تا محدوده قدیمی هم دیده شود.
    const zone: AdminProductShippingMapZone | null =
      form.zone ??
      (point && form.radius.trim() !== "" && Number.isFinite(radiusKm) && radiusKm > 0
        ? { type: "circle", center: [lng, lat], radius_m: radiusKm * 1000 }
        : null);
    if (!point && !zone) return null;
    const center = point ?? getShippingMapZoneCenter(zone as AdminProductShippingMapZone);
    return { zone, center, point };
  }, [form]);

  // یک ردیف به ازای هر انبار؛ فروشنده بدون انبار یک ردیف خالی می گیرد تا
  // ادمین ببیند چه کسی هنوز شهر انبار ثبت نکرده. ردیف فروشگاه پلتفرم جدا
  // نمی شود چون انبارهایش همان ردیف های پلتفرم بالای جدول اند.
  const rows: WarehouseListRow[] = [
    ...platform.map((warehouse) => ({
      id: `platform-${warehouse.id}`,
      ownerName: t("admin.shipping.platformStoreOwner"),
      platformWarehouse: warehouse,
      name: warehouse.name,
      cityName: warehouse.city_name,
      latitude: warehouse.latitude,
      longitude: warehouse.longitude,
      radiusKm: warehouse.delivery_radius_km,
      zone: warehouse.delivery_zone,
      hasCoords: warehouse.has_coords,
      isDefault: warehouse.is_default,
      ready: warehouse.city_id !== null,
    })),
    ...suppliers
      .filter((supplier) => !supplier.is_platform_store)
      .flatMap((supplier: AdminSupplierWarehouseOverview): WarehouseListRow[] =>
        supplier.warehouses.length === 0
          ? [
              {
                id: `supplier-${supplier.id}`,
                ownerName: supplier.name,
                platformWarehouse: null,
                name: null,
                cityName: null,
                latitude: null,
                longitude: null,
                radiusKm: null,
                zone: null,
                hasCoords: false,
                isDefault: false,
                ready: supplier.ready,
              },
            ]
          : supplier.warehouses.map((warehouse) => ({
              id: `supplier-warehouse-${warehouse.id}`,
              ownerName: supplier.name,
              platformWarehouse: null,
              name: warehouse.name,
              cityName: warehouse.city_name,
              latitude: warehouse.latitude,
              longitude: warehouse.longitude,
              radiusKm: warehouse.delivery_radius_km,
              zone: warehouse.delivery_zone,
              hasCoords: warehouse.has_coords,
              isDefault: warehouse.is_default,
              ready: warehouse.city_id !== null,
            }))
      ),
  ];

  const term = search.trim().toLowerCase();
  const visibleRows = term
    ? rows.filter((row) =>
        [row.ownerName, row.name ?? "", row.cityName ?? ""]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      )
    : rows;

  function openEdit(warehouse: AdminWarehouseRow | null) {
    setFormError("");
    setMapOpen(false);
    setMapView(null);
    if (!warehouse) {
      setForm(EMPTY_FORM);
      return;
    }
    setForm({
      id: warehouse.id,
      name: warehouse.name,
      cityId: warehouse.city_id,
      address: warehouse.address ?? "",
      lat: warehouse.latitude != null ? String(warehouse.latitude) : "",
      lng: warehouse.longitude != null ? String(warehouse.longitude) : "",
      radius: warehouse.delivery_radius_km != null ? String(warehouse.delivery_radius_km) : "",
      zone: warehouse.delivery_zone ?? null,
      isDefault: warehouse.is_default,
    });
  }

  /** نقشه فقط خواندنی موقعیت/محدوده همان ردیف */
  function openMapView(row: WarehouseListRow) {
    const point =
      row.hasCoords && row.latitude != null && row.longitude != null
        ? { lat: row.latitude, lng: row.longitude }
        : null;
    const zone = row.zone;
    const center = point ?? (zone ? getShippingMapZoneCenter(zone) : null);
    if (!center) return;
    setMapOpen(false);
    setMapPortalHost(overlayHostRef?.current ?? null);
    setMapView({ center, point, zone });
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form) return;
    if (!form.name.trim()) {
      setFormError(t("admin.shipping.warehouseNameRequired"));
      return;
    }
    if (!form.cityId) {
      setFormError(t("admin.shipping.warehouseCityRequired"));
      return;
    }

    const latText = normalizeAmountDigits(form.lat.trim());
    const lngText = normalizeAmountDigits(form.lng.trim());
    if ((latText === "") !== (lngText === "")) {
      setFormError(t("admin.shipping.warehouseCoordsPair"));
      return;
    }
    const latNum = latText === "" ? null : Number(latText);
    const lngNum = lngText === "" ? null : Number(lngText);
    if ((latNum !== null && Number.isNaN(latNum)) || (lngNum !== null && Number.isNaN(lngNum))) {
      setFormError(t("admin.shipping.warehouseCoordsInvalid"));
      return;
    }
    const radiusText = normalizeAmountDigits(form.radius.trim());

    setFormError("");
    try {
      await saveWarehouse.mutateAsync({
        id: form.id,
        body: {
          name: form.name.trim(),
          city_id: form.cityId,
          address: form.address.trim() || null,
          latitude: latNum,
          longitude: lngNum,
          delivery_radius_km: radiusText === "" ? null : Number(radiusText),
          delivery_zone: form.zone,
          is_default: form.isDefault,
        },
      });
      toast.success(t("admin.shipping.warehouseSaved"));
      setForm(null);
    } catch (err) {
      setFormError(toApiError(err).message);
    }
  }

  async function remove(warehouse: AdminWarehouseRow) {
    if (!window.confirm(t("admin.shipping.warehouseDeleteConfirm"))) return;
    try {
      await deleteWarehouse.mutateAsync(warehouse.id);
      toast.success(t("admin.shipping.warehouseDeleted"));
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

  // نقشه محدوده پیک: داخل ریشه پنل رندر می شود تا عنوان/سرچ/تب ها/فهرست زیرش
  // پنهان شوند و فقط بوردر بیرونی بماند؛ بدون میزبان، همان جای بخش باز می شود.
  const zoneMapOverlay =
    form && mapOpen ? (
      <AdminProductShippingMapOverlay
        initialZone={mapStart?.zone ?? null}
        initialCenter={mapStart?.center ?? null}
        initialPoint={mapStart?.point ?? null}
        enablePointPick
        onClose={() => setMapOpen(false)}
        onConfirm={(zone, point) => {
          // پین موقعیت دقیق مقدم است؛ اگر کاربر پینی نگذاشته باشد مرکز محدوده
          // به عنوان مختصات انبار ذخیره می شود.
          const center = point ?? (zone ? getShippingMapZoneCenter(zone) : null);
          if (!center) return;
          // شعاع پیک: اگر محدوده ای رسم نشده، عدد فیلد همانطور دست نخورده می ماند
          // (خالی = بدون محدودیت، عدد = شعاع کیلومتری) و اگر محدوده رسم شده باشد
          // شعاع از خود محدوده دربیاید (دایره = شعاع خودش، چندضلعی = دایره پوشاننده).
          const radius = zone
            ? String(
                Math.min(
                  10_000,
                  Math.max(0.01, Math.round(getShippingMapZoneRadiusMeters(zone) / 10) / 100)
                )
              )
            : form.radius.trim();
          setForm({
            ...form,
            lat: String(Number(center.lat.toFixed(6))),
            lng: String(Number(center.lng.toFixed(6))),
            radius,
            zone,
          });
          setMapOpen(false);
        }}
      />
    ) : null;

  // نقشه نمایش موقعیت انبار (بدون رسم/ویرایش)
  const viewMapOverlay = mapView ? (
    <AdminProductShippingMapOverlay
      readOnly
      initialZone={mapView.zone}
      initialCenter={mapView.center}
      initialPoint={mapView.point}
      onConfirm={() => setMapView(null)}
      onClose={() => setMapView(null)}
    />
  ) : null;

  const overlay = zoneMapOverlay ?? viewMapOverlay;

  const columns: DataTableColumn<WarehouseListRow>[] = [
    {
      key: "owner",
      header: t("admin.shipping.warehouseOwner"),
      align: "start",
      className: "whitespace-nowrap max-w-[12rem] truncate",
      render: (row) => (
        <span className="block truncate font-dana-medium text-zinc-700 dark:text-white">
          {row.ownerName}
        </span>
      ),
    },
    {
      key: "name",
      header: t("admin.shipping.warehouseName"),
      align: "start",
      className: "whitespace-nowrap",
      render: (row) =>
        row.name ? (
          <span className="text-zinc-600 dark:text-zinc-300">{row.name}</span>
        ) : (
          <span className="text-zinc-400 dark:text-zinc-500">{t("admin.shipping.warehouseNotRegistered")}</span>
        ),
    },
    {
      key: "city",
      header: t("admin.shipping.originsCity"),
      align: "center",
      className: "whitespace-nowrap",
      render: (row) =>
        row.cityName ?? (
          <span className="text-zinc-400 dark:text-zinc-500">{t("admin.shipping.warehouseNotRegistered")}</span>
        ),
    },
    {
      key: "radius",
      header: (
        <span className="flex flex-col items-center leading-tight">
          <span>{t("admin.shipping.warehouseRadiusLabel")}</span>
          <span className="text-[10px] font-normal text-gray-400 dark:text-gray-500">
            {t("admin.shipping.kmUnit")}
          </span>
        </span>
      ),
      align: "center",
      className: "whitespace-nowrap max-lg:hidden",
      render: (row) => (
        <span className="tabular-nums">
          {row.radiusKm != null ? ensureDigitsForLocale(String(row.radiusKm), locale) : "—"}
        </span>
      ),
    },
    {
      key: "status",
      header: t("admin.shipping.columnStatus"),
      align: "center",
      className: "whitespace-nowrap",
      render: (row) =>
        row.name === null ? (
          <StatusBadge status="pending" label={t("admin.shipping.warehouseNotReady")} />
        ) : row.isDefault ? (
          <StatusBadge status="approved" label={t("admin.shipping.platformDefaultBadge")} />
        ) : (
          // رنگ متفاوت با بج «بدون شهر انبار» (زرد): ثبت شده آبی است
          <StatusBadge status="new" label={t("admin.shipping.warehouseRegisteredStatus")} />
        ),
    },
    {
      key: "actions",
      header: t("admin.shipping.columnActions"),
      align: "center",
      // عرض ستون به اندازه محتوای خودش؛ فضای آزاد بین سایر ستون ها پخش می شود
      className: "w-[1%] whitespace-nowrap",
      render: (row) => (
        <div className="flex justify-center gap-1.5">
          {row.platformWarehouse && (
            <>
              <button
                type="button"
                onClick={() => openEdit(row.platformWarehouse)}
                className={`${ADMIN_SECONDARY_ACTION_CLASS} shrink-0 whitespace-nowrap`}
              >
                {t("common.edit")}
              </button>
              <button
                type="button"
                onClick={() => void remove(row.platformWarehouse as AdminWarehouseRow)}
                className="shrink-0 whitespace-nowrap rounded-xl border border-red-200 px-3 py-1.5 text-xs font-dana text-red-500 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
              >
                {t("common.delete")}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => openMapView(row)}
            disabled={!row.hasCoords && !row.zone}
            title={t("admin.shipping.viewOnMap")}
            // برای فروشنده ها فقط همین دکمه هست: تمام عرض ستون عملیات
            className={`${ADMIN_SECONDARY_ACTION_CLASS} shrink-0 justify-center whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${
              row.platformWarehouse ? "" : "w-full"
            }`}
          >
            {/* ردیف فروشنده فقط همین دکمه را دارد: متن کامل و وسط چین */}
            {t(row.platformWarehouse ? "admin.shipping.viewOnMap" : "admin.shipping.viewOnMapFull")}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-2">
      {!embedded && (
        <div className="shrink-0">
          <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
            {t("admin.shipping.originsTitle")}
          </h2>
          <p className="mt-1 text-xs font-dana text-zinc-500 dark:text-zinc-400">
            {t("admin.shipping.originsDescription")}
          </p>
        </div>
      )}

      {/* فرم ایجاد/ویرایش انبار پلتفرم - بدون کادر اضافه دور لیست */}
      {form && (
        <form onSubmit={submit} className="relative flex min-h-0 flex-1 flex-col gap-2">
          {/* کادر دور فیلدها؛ دکمه ذخیره بیرون آن و پایین فرم می ماند */}
          <div className="dropdown-scroll min-h-0 flex-1 overflow-y-auto rounded-2xl border border-gray-100 p-3 dark:border-white/10">
            <div className="grid gap-2 lg:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                  {t("admin.shipping.warehouseName")}
                </span>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                  {t("admin.shipping.originsCity")}
                </span>
                <AdminCityPicker
                  label=""
                  value={form.cityId}
                  onChange={(id) => setForm({ ...form, cityId: id })}
                />
              </div>
              <label className="flex flex-col gap-1 lg:col-span-2">
                <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                  {t("admin.shipping.warehouseAddress")}
                </span>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className={INPUT_CLASS}
                />
              </label>
              {/* مختصات، شعاع پیک و انتخاب از روی نقشه - یک ردیف ۴ ستونه مساوی (3fr) */}
              <div className="grid grid-cols-2 gap-2 lg:col-span-2 lg:grid-cols-[repeat(4,3fr)]">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                    {t("admin.shipping.warehouseLat")}
                  </span>
                  <input
                    dir="ltr"
                    inputMode="decimal"
                    // نمایش با ارقام locale (فارسی/عربی)؛ مقدار ذخیره‌شده لاتین می‌ماند
                    value={ensureDigitsForLocale(form.lat, locale)}
                    onChange={(e) =>
                      setForm({ ...form, lat: sanitizeNumericInput(e.target.value, { allowDecimal: true }) })
                    }
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                    {t("admin.shipping.warehouseLng")}
                  </span>
                  <input
                    dir="ltr"
                    inputMode="decimal"
                    value={ensureDigitsForLocale(form.lng, locale)}
                    onChange={(e) =>
                      setForm({ ...form, lng: sanitizeNumericInput(e.target.value, { allowDecimal: true }) })
                    }
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                    {t("admin.shipping.warehouseRadius")}
                  </span>
                  <input
                    dir="ltr"
                    inputMode="decimal"
                    value={ensureDigitsForLocale(form.radius, locale)}
                    onChange={(e) =>
                      setForm({ ...form, radius: sanitizeNumericInput(e.target.value, { allowDecimal: true }) })
                    }
                    className={INPUT_CLASS}
                  />
                </label>
                <div className="flex items-end">
                  {/* همان ارتفاع و عرض فیلدهای هم ردیف (h-11) */}
                  <button
                    type="button"
                    onClick={() => {
                      setMapView(null);
                      setMapPortalHost(overlayHostRef?.current ?? null);
                      setMapOpen(true);
                    }}
                    className={`${ADMIN_SECONDARY_ACTION_CLASS} h-11 w-full justify-center`}
                  >
                    {t("admin.shipping.pickOnMap")}
                  </button>
                </div>
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-xs font-dana text-zinc-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                />
                {t("admin.shipping.warehouseDefaultLabel")}
              </label>
            </div>
            {formError && <p className="text-xs font-dana text-red-500">{formError}</p>}
          </div>
          {/* دکمه ذخیره تمام عرض فرم - استایل پیش فرض دکمه های پنل ادمین */}
          <div className="shrink-0">
            <button
              type="submit"
              disabled={saveWarehouse.isPending}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full`}
            >
              {saveWarehouse.isPending ? t("common.saving") : t("common.save")}
            </button>
          </div>
        </form>
      )}

      {/* وقتی فرم ثبت/ویرایش انبار باز است فهرست پنهان می شود؛ بعد از ثبت یا لغو
          دوباره به همین فهرست برمی گردیم. */}
      {!form && (
        <AdminListWithScrollbarRail contentKey={`warehouses-${term}-${visibleRows.length}`} scrollableX>
          <DataTable
            columns={columns}
            data={visibleRows}
            dir="rtl"
            scrollable={false}
            keepHeaderWhenEmpty
            emptyMessage={t("admin.shipping.platformWarehouseEmpty")}
            wrapperClassName="rounded-none border-0"
            tableClassName="min-w-full admin-warehouse-table"
          />
        </AdminListWithScrollbarRail>
      )}

      {overlay && mapPortalHost ? createPortal(overlay, mapPortalHost) : overlay}
    </div>
  );
}
