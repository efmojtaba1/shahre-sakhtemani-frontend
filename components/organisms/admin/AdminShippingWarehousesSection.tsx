"use client";

import { useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminCityPicker } from "@/components/molecules/admin/AdminCityPicker";
import { DataTable } from "@/components/molecules/dashboard/DataTable";
import { StatusBadge } from "@/components/molecules/dashboard/StatusBadge";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminShippingWarehouses,
  useDeleteAdminWarehouse,
  useSaveAdminWarehouse,
  type AdminSupplierWarehouseOverview,
  type AdminWarehouseRow,
} from "@/hooks/queries/use-admin-shipping";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { toApiError } from "@/lib/api/client";
import { ensureDigitsForLocale, normalizeAmountDigits } from "@/lib/i18n/format";

/**
 * «انبارهای ارسال» در پنل ادمین.
 *
 * تصمیم محصول: شهر انبار فروشندگان را خودِ فروشنده در پنل خودش ثبت می‌کند و
 * ادمین دخالتی ندارد؛ ادمین فقط انبارِ «فروشگاه شهر ساختمانی» (انبار پلتفرم،
 * supplier_id = null) را با شهر، مختصات و شعاع پیک تنظیم می‌کند. انبارهای
 * فروشندگان اینجا فقط‌خواندنی‌اند تا ادمین ببیند چه کسی هنوز شهر انبار ثبت نکرده.
 */

type PlatformForm = {
  id: number | null;
  name: string;
  cityId: number | null;
  address: string;
  lat: string;
  lng: string;
  radius: string;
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
  isDefault: true,
};

const INPUT_CLASS =
  "h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm font-dana text-zinc-700 outline-none transition-all focus:border-orange-300 focus:ring-2 focus:ring-orange-300/20 dark:border-white/20 dark:bg-zinc-800 dark:text-white";

export function AdminShippingWarehousesSection({
  embedded = false,
  search = "",
}: {
  embedded?: boolean;
  search?: string;
} = {}) {
  const { t, locale } = useLocale();
  const { data, isLoading, isError, refetch } = useAdminShippingWarehouses();
  const saveWarehouse = useSaveAdminWarehouse();
  const deleteWarehouse = useDeleteAdminWarehouse();

  const [form, setForm] = useState<PlatformForm | null>(null);
  const [formError, setFormError] = useState("");

  const platform = data?.platform ?? [];
  const suppliers = data?.suppliers ?? [];

  const term = search.trim().toLowerCase();
  const visibleSuppliers = term
    ? suppliers.filter((supplier) =>
        [supplier.name, supplier.city_name ?? "", ...supplier.warehouses.map((w) => `${w.name} ${w.city_name ?? ""}`)]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term))
      )
    : suppliers;

  function openEdit(warehouse: AdminWarehouseRow | null) {
    setFormError("");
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

  const supplierColumns = [
    {
      key: "supplier",
      header: t("admin.shipping.originsSupplier"),
      align: "start" as const,
      className: "max-w-[12rem] truncate",
      render: (supplier: AdminSupplierWarehouseOverview) => (
        <span className="block truncate font-dana-medium text-zinc-700 dark:text-white">
          {supplier.name}
          {supplier.is_platform_store && (
            <span className="ms-1 text-[11px] text-zinc-400">{t("admin.shipping.platformStoreBadge")}</span>
          )}
        </span>
      ),
    },
    {
      key: "warehouses",
      header: t("admin.shipping.warehouseColumn"),
      align: "center" as const,
      render: (supplier: AdminSupplierWarehouseOverview) =>
        supplier.warehouses.length === 0 ? (
          <span className="text-zinc-400 dark:text-zinc-500">{t("admin.shipping.warehouseNone")}</span>
        ) : (
          <div className="flex flex-col items-center gap-1">
            {supplier.warehouses.map((warehouse) => (
              <span key={warehouse.id} className="text-xs text-zinc-600 dark:text-zinc-300">
                {warehouse.name} —{" "}
                {warehouse.city_name ?? (
                  <span className="text-zinc-400">{t("admin.shipping.warehouseNoCity")}</span>
                )}
                {warehouse.is_default && (
                  <span className="ms-1 text-[10px] text-orange-500 dark:text-orange-200">
                    ({t("admin.shipping.platformDefaultBadge")})
                  </span>
                )}
              </span>
            ))}
          </div>
        ),
    },
    {
      key: "status",
      header: t("admin.shipping.columnStatus"),
      align: "center" as const,
      className: "whitespace-nowrap",
      render: (supplier: AdminSupplierWarehouseOverview) =>
        supplier.ready ? (
          <StatusBadge status="approved" label={t("admin.shipping.warehouseReady")} />
        ) : (
          <StatusBadge status="pending" label={t("admin.shipping.warehouseNotReady")} />
        ),
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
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

      {/* انبار فروشگاه شهر ساختمانی — تنها انباری که ادمین تنظیم می‌کند */}
      <div className="shrink-0 rounded-2xl border border-gray-100 p-3 dark:border-white/10">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-morabba-medium text-zinc-700 dark:text-white">
              {t("admin.shipping.platformWarehousesTitle")}
            </p>
            <p className="mt-0.5 text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
              {t("admin.shipping.platformWarehousesHint")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openEdit(null)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("admin.shipping.warehouseAdd")}
          </button>
        </div>

        <AdminListWithScrollbarRail contentKey={`platform-${platform.length}`} scrollableX>
          <DataTable
            columns={platformColumns}
            data={platform}
            dir="rtl"
            scrollable={false}
            keepHeaderWhenEmpty
            emptyMessage={t("admin.shipping.platformWarehouseEmpty")}
            wrapperClassName="rounded-none border-0"
            tableClassName="min-w-full"
          />
        </AdminListWithScrollbarRail>

        {form && (
          <form onSubmit={submit} className="mt-3 space-y-2 rounded-xl border border-gray-100 p-3 dark:border-white/10">
            <p className="text-xs font-morabba-medium text-zinc-700 dark:text-white">
              {form.id === null ? t("admin.shipping.warehouseFormCreate") : t("admin.shipping.warehouseFormEdit")}
            </p>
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

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={saveWarehouse.isPending}
                className="rounded-xl bg-orange-300 px-4 py-2 text-xs font-dana text-zinc-800 disabled:opacity-60 dark:bg-orange-300 dark:text-zinc-900"
              >
                {saveWarehouse.isPending ? t("common.saving") : t("common.save")}
              </button>
              <button
                type="button"
                onClick={() => setForm(null)}
                className={ADMIN_SECONDARY_ACTION_CLASS}
              >
                {t("common.cancel")}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* انبارهای فروشندگان — فقط‌خواندنی */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 p-3 dark:border-white/10">
        <div className="mb-2 flex shrink-0 items-center justify-between gap-2">
          <div>
            <p className="text-sm font-morabba-medium text-zinc-700 dark:text-white">
              {t("admin.shipping.supplierWarehousesTitle")}
            </p>
            <p className="mt-0.5 text-[11px] font-dana text-zinc-500 dark:text-zinc-400">
              {t("admin.shipping.supplierWarehousesHint")}
            </p>
          </div>
        </div>

        <AdminListWithScrollbarRail
          contentKey={`suppliers-${term}-${visibleSuppliers.length}`}
          scrollableX
          snapOnMobile
        >
          <DataTable
            columns={supplierColumns}
            data={visibleSuppliers}
            dir="rtl"
            scrollable={false}
            keepHeaderWhenEmpty
            emptyMessage={t("common.noData")}
            wrapperClassName="rounded-none border-0"
            tableClassName="min-w-full"
          />
        </AdminListWithScrollbarRail>
      </div>
    </div>
  );
}
