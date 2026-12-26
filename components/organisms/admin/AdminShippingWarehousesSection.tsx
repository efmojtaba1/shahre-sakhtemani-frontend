"use client";

import { useMemo, useState, type FormEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { toast } from "react-toastify";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { AdminProductShippingMapOverlay } from "./AdminProductShippingMapOverlay";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminShippingWarehouses,
  useDeleteAdminWarehouse,
  useSaveAdminWarehouse,
  type AdminWarehouseRow,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";
import {
  getShippingMapZoneCenter,
  getShippingMapZoneRadiusMeters,
} from "@/lib/admin-shipping-map-zone";
import type { AdminProductShippingMapZone } from "@/types/admin-product-catalog";

/**
 * «انبارهای ارسال» پلتفرم در پنل ادمین.
 *
 * تصمیم محصول: شهر انبار فروشندگان را خودِ فروشنده در پنل خودش ثبت می‌کند و
 * ادمین دخالتی ندارد؛ ادمین فقط انبارِ «فروشگاه شهر ساختمانی» (انبار پلتفرم،
 * supplier_id = null) را با شهر، مختصات و شعاع پیک تنظیم می‌کند. انبارهای
 * فروشندگان در تب جداگانه (`AdminSupplierWarehousesSection`) فقط‌خواندنی‌اند.
 *
 * دکمهٔ «افزودن انبار» در هدر صفحه (`AdminShippingRoutesPanel`) کنار عنوان است،
 * مثل «تعرفهٔ جدید» در تب تعرفه‌های مسافتی؛ با هر کلیک یک `addToken` جدید
 * می‌آید و فرم ایجاد همین‌جا باز می‌شود.
 */

type PlatformForm = {
  id: number | null;
  name: string;
  cityId: number | null;
  address: string;
  lat: string;
  lng: string;
  radius: string;
  /** محدودهٔ دقیق رسم‌شده روی نقشه (چندضلعی یا دایره) — از شعاع دقیق‌تر است */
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

export function AdminShippingWarehousesSection({
  embedded = false,
  search = "",
  addToken = 0,
  overlayHostRef,
}: {
  embedded?: boolean;
  search?: string;
  addToken?: number;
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
  const [mapPortalHost, setMapPortalHost] = useState<HTMLElement | null>(null);
  // توکن دکمهٔ هدر: تغییرش (همان رندر، بدون افکت) فرم ایجاد را باز می‌کند
  const [handledAddToken, setHandledAddToken] = useState(addToken);
  if (addToken !== handledAddToken) {
    setHandledAddToken(addToken);
    setFormError("");
    setMapOpen(false);
    setForm(EMPTY_FORM);
  }

  const platform = data?.platform ?? [];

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
    // محدودهٔ ذخیره‌شده همان شکل قبلی (چندضلعی/دایره) را برمی‌گرداند؛ فقط اگر نبود
    // از شعاع، دایره ساخته می‌شود تا محدودهٔ قدیمی هم دیده شود.
    const zone: AdminProductShippingMapZone | null =
      form.zone ??
      (point && form.radius.trim() !== "" && Number.isFinite(radiusKm) && radiusKm > 0
        ? { type: "circle", center: [lng, lat], radius_m: radiusKm * 1000 }
        : null);
    if (!point && !zone) return null;
    const center = point ?? getShippingMapZoneCenter(zone as AdminProductShippingMapZone);
    return { zone, center, point };
  }, [form]);

  const term = search.trim().toLowerCase();
  const visiblePlatform = term
    ? platform.filter((warehouse) =>
        [warehouse.name, warehouse.city_name ?? "", warehouse.address ?? ""]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      )
    : platform;

  function openEdit(warehouse: AdminWarehouseRow | null) {
    setFormError("");
    setMapOpen(false);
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
          // پینِ موقعیت دقیق مقدم است؛ اگر کاربر پینی نگذاشته باشد مرکز محدوده
          // به عنوان مختصات انبار ذخیره می شود.
          const center = point ?? (zone ? getShippingMapZoneCenter(zone) : null);
          if (!center) return;
          // شعاع پیک: اگر محدوده ای رسم نشده، عددِ فیلد همانطور دست نخورده می ماند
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

  const platformColumns = [
    {
      key: "name",
      header: t("admin.shipping.warehouseName"),
      align: "start" as const,
      className: "whitespace-nowrap",
      render: (warehouse: AdminWarehouseRow) => (
        <span className="flex items-center gap-2 font-dana-medium text-zinc-700 dark:text-white">
          {warehouse.name}
          {warehouse.is_default && (
            <span className="rounded-lg bg-orange-300/15 px-2 py-0.5 text-[11px] font-dana text-orange-500 dark:text-orange-200">
              {t("admin.shipping.platformDefaultBadge")}
            </span>
          )}
        </span>
      ),
    },
    {
      key: "city",
      header: t("admin.shipping.originsCity"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (warehouse: AdminWarehouseRow) =>
        warehouse.city_name ?? (
          <span className="text-zinc-400 dark:text-zinc-500">{t("admin.shipping.warehouseNoCity")}</span>
        ),
    },
    {
      key: "coords",
      header: t("admin.shipping.warehouseCoords"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (warehouse: AdminWarehouseRow) =>
        warehouse.has_coords ? (
          <span dir="ltr" className="tabular-nums text-zinc-600 dark:text-zinc-300">
            {warehouse.latitude}, {warehouse.longitude}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "radius",
      header: t("admin.shipping.warehouseRadius"),
      align: "center" as const,
      className: "whitespace-nowrap max-lg:hidden",
      render: (warehouse: AdminWarehouseRow) => (
        <span className="tabular-nums">
          {warehouse.delivery_radius_km != null
            ? ensureDigitsForLocale(String(warehouse.delivery_radius_km), locale)
            : "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: t("admin.shipping.columnActions"),
      align: "center" as const,
      className: "w-[11.5rem] min-w-[11.5rem] whitespace-nowrap",
      render: (warehouse: AdminWarehouseRow) => (
        <div className="flex justify-center gap-1.5">
          <button
            type="button"
            onClick={() => openEdit(warehouse)}
            className={`${ADMIN_SECONDARY_ACTION_CLASS} whitespace-nowrap`}
          >
            {t("common.edit")}
          </button>
          <button
            type="button"
            onClick={() => void remove(warehouse)}
            className="whitespace-nowrap rounded-xl border border-red-200 px-3 py-1.5 text-xs font-dana text-red-500 transition-colors hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10"
          >
            {t("common.delete")}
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

      {/* فرم ایجاد/ویرایش انبار — بدون کادر اضافه دور لیست */}
      {form && (
        <form onSubmit={submit} className="relative flex min-h-0 flex-1 flex-col gap-2">
          {/* کادر دور فیلدها؛ دکمه‌ها بیرون آن و پایین فرم می‌مانند */}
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
              {/* مختصات، شعاع پیک و انتخاب از روی نقشه — یک ردیف ۴ ستونهٔ مساوی (3fr) */}
              <div className="grid grid-cols-2 gap-2 lg:col-span-2 lg:grid-cols-[repeat(4,3fr)]">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                    {t("admin.shipping.warehouseLat")}
                  </span>
                  <input
                    dir="ltr"
                    inputMode="decimal"
                    value={form.lat}
                    onChange={(e) => setForm({ ...form, lat: e.target.value })}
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
                    value={form.lng}
                    onChange={(e) => setForm({ ...form, lng: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
                    {t("admin.shipping.warehouseRadius")}
                  </span>
                  <input
                    dir="ltr"
                    inputMode="numeric"
                    value={form.radius}
                    onChange={(e) => setForm({ ...form, radius: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </label>
                <div className="flex items-end">
                  {/* همان ارتفاع و عرض فیلدهای هم‌ردیف (h-11) */}
                  <button
                    type="button"
                    onClick={() => {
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
          {/* دو دکمه هر کدام نصف عرض فرم — استایل پیش‌فرض دکمه‌های پنل ادمین */}
          <div className="flex shrink-0 gap-2">
            <button
              type="submit"
              disabled={saveWarehouse.isPending}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} flex-1`}
            >
              {saveWarehouse.isPending ? t("common.saving") : t("common.save")}
            </button>
            <button
              type="button"
              onClick={() => setForm(null)}
              className={`${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} flex-1 whitespace-nowrap border-gray-300/60 bg-transparent text-zinc-600 hover:bg-gray-100 dark:border-white/15 dark:text-gray-300 dark:hover:bg-white/5`}
            >
              {t("common.cancel")}
            </button>
          </div>
        </form>
      )}

      {/* وقتی فرم ثبت/ویرایش انبار باز است فهرست پنهان می‌شود؛ بعد از ثبت یا لغو
          دوباره به همین فهرست برمی‌گردیم. */}
      {!form && (
        <AdminListWithScrollbarRail contentKey={`platform-${term}-${visiblePlatform.length}`} scrollableX>
          <DataTable
            columns={platformColumns}
            data={visiblePlatform}
            dir="rtl"
            scrollable={false}
            keepHeaderWhenEmpty
            emptyMessage={t("admin.shipping.platformWarehouseEmpty")}
            wrapperClassName="rounded-none border-0"
            tableClassName="min-w-full"
          />
        </AdminListWithScrollbarRail>
      )}

      {zoneMapOverlay && mapPortalHost
        ? createPortal(zoneMapOverlay, mapPortalHost)
        : zoneMapOverlay}
    </div>
  );
}
