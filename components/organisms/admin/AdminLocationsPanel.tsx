"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useDeferredValue, useMemo, useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/molecules/dashboard/DataTable";
import { AdminListWithScrollbarRail } from "@/components/molecules/dashboard/AdminListWithScrollbarRail";
import { AdminPanelSearchBar } from "@/components/molecules/dashboard/AdminPanelSearchBar";
import { AdminCatalogTableActions } from "@/components/molecules/admin/AdminCatalogTableActions";
import { AdminLocationFormPanel } from "@/components/organisms/admin/AdminLocationFormPanel";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useAdminCities,
  useAdminProvinces,
  useDeleteAdminCity,
  useDeleteAdminProvince,
} from "@/hooks/queries/use-admin-locations";
import {
  ADMIN_PANEL_FADE_OVERLAY_CLASS,
  ADMIN_MOBILE_FIXED_VIEW_CLASS, ADMIN_SIDEBAR_MATCH_STACK_CLASS,
} from "@/lib/admin-panel-layout";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_SECONDARY_ACTION_CLASS } from "@/lib/admin-user-panel-layout";
import {
  formatOptionalCell,
  getVisibleCoordColumns,
  hasPhoneCode,
  LOCATION_DESKTOP_NAME_TEXT_CLASS,
  locationTableColumnClass,
  LOCATIONS_TABLE_CLASS,
  type LocationCoordColumnKey,
} from "@/lib/iran-locations/location-list-columns";
import type { IranCity, IranProvince } from "@/lib/iran-locations/types";

type PanelView = "provinces" | "cities";
type FormOverlay =
  | null
  | { mode: "create"; kind: "province" }
  | { mode: "create"; kind: "city" }
  | { mode: "edit"; kind: "province"; item: IranProvince }
  | { mode: "edit"; kind: "city"; item: IranCity };

const COORD_HEADER_KEYS: Record<
  LocationCoordColumnKey,
  "admin.locationsPanel.longitude" | "admin.locationsPanel.latitude"
> = {
  lon: "admin.locationsPanel.longitude",
  lat: "admin.locationsPanel.latitude",
};

function buildLocationTableColumns<T extends IranCity | IranProvince>(options: {
  t: (key: string) => string;
  rows: T[];
  showPhone: boolean;
  /** دسکتاپ — چیدمان ستون‌ها مثل شهرها؛ کد تلفن فقط موبایل */
  hidePhoneOnDesktop?: boolean;
  showEnNameOnMobile?: boolean;
  nameColumn: DataTableColumn<T>;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  getCoord: (
    row: T,
    key: LocationCoordColumnKey
  ) => string | number | null | undefined;
}): DataTableColumn<T>[] {
  const {
    t,
    rows,
    showPhone,
    hidePhoneOnDesktop = false,
    showEnNameOnMobile,
    nameColumn,
    onEdit,
    onDelete,
    getCoord,
  } = options;
  const visible = {
    lon: rows.some((r) => {
      const v = getCoord(r, "lon");
      return v != null && v !== "" && String(v).trim().length > 0;
    }),
    lat: rows.some((r) => {
      const v = getCoord(r, "lat");
      return v != null && v !== "" && String(v).trim().length > 0;
    }),
    phone: showPhone && !hidePhoneOnDesktop,
    mobilePhone: showPhone,
    mobileEnName: showEnNameOnMobile ?? false,
  };

  const width = (key: Parameters<typeof locationTableColumnClass>[0]) =>
    locationTableColumnClass(key, visible);

  const coordColumns: DataTableColumn<T>[] = getVisibleCoordColumns(rows).map(
    (key) => ({
      key,
      header: (() => {
        const label = t(COORD_HEADER_KEYS[key]);
        const [first, ...rest] = label.split(" ");
        return (
          <span title={label} className="block text-xs leading-tight">
            {first}
            {rest.length > 0 && (
              <>
                <br />
                {rest.join(" ")}
              </>
            )}
          </span>
        );
      })(),
      align: "center" as const,
      className: width(key),
      render: (r: T) => {
        const text = formatOptionalCell(getCoord(r, key));
        const title = text !== "—" ? text : undefined;
        return (
          <span
            dir="ltr"
            title={title}
            className="block truncate text-center text-xs tabular-nums"
          >
            {text}
          </span>
        );
      },
    })
  );

  const columns: DataTableColumn<T>[] = [
    nameColumn,
    {
      key: "en_name",
      header: t("admin.locationsPanel.enName"),
      align: "center" as const,
      className: width("en_name"),
      render: (r: T) => {
        const text = formatOptionalCell(
          "en_name" in r ? r.en_name : undefined
        );
        const title = text !== "—" ? text : undefined;
        return (
          <span
            dir="ltr"
            title={title}
            className={`max-lg:block text-center ${LOCATION_DESKTOP_NAME_TEXT_CLASS}`}
          >
            {text}
          </span>
        );
      },
    },
    ...coordColumns,
  ];

  if (showPhone) {
    columns.push({
      key: "phone",
      header: t("admin.locationsPanel.phoneCode"),
      align: "center" as const,
      className: width("phone"),
      render: (r: T) => {
        const phone =
          "phone_code" in r ? (r as IranProvince).phone_code : undefined;
        return (
          <span
            dir="ltr"
            title={phone != null ? String(phone) : undefined}
            className="block truncate text-center tabular-nums"
          >
            {phone ?? "—"}
          </span>
        );
      },
    });
  }

  columns.push({
    key: "actions",
    header: t("common.actions"),
    align: "center" as const,
    className: width("actions"),
    render: (r: T) => (
      <div className="flex w-full items-center justify-center">
        <AdminCatalogTableActions
          isEditing={false}
          onSave={() => {}}
          onCancel={() => {}}
          onEdit={() => onEdit(r)}
          onDelete={() => onDelete(r)}
          stopRowClick
          nowrap
          compactMobile
          rowClassName="max-lg:flex-wrap"
        />
      </div>
    ),
  });

  return columns;
}

export function AdminLocationsPanel() {
  const { t, dir } = useLocale();
  const [view, setView] = useState<PanelView>("provinces");
  const [selectedProvince, setSelectedProvince] = useState<IranProvince | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearch = useDeferredValue(searchQuery);
  const [formOverlay, setFormOverlay] = useState<FormOverlay>(null);
  const deleteProvince = useDeleteAdminProvince();
  const deleteCity = useDeleteAdminCity();
  const [pendingDelete, setPendingDelete] = useState<{
    kind: "province" | "city";
    id: number;
    name: string;
  } | null>(null);

  const {
    data: provinces = [],
    isLoading: provincesLoading,
    isError: provincesError,
    refetch: refetchProvinces,
  } = useAdminProvinces(deferredSearch);

  const {
    data: cities = [],
    isLoading: citiesLoading,
    isError: citiesError,
    refetch: refetchCities,
  } = useAdminCities(selectedProvince?.id ?? null, deferredSearch);

  const provinceColumns = useMemo(
    () =>
      buildLocationTableColumns({
        t,
        rows: provinces,
        showPhone: hasPhoneCode(provinces),
        hidePhoneOnDesktop: true,
        onEdit: (r) =>
          setFormOverlay({ mode: "edit", kind: "province", item: r }),
        onDelete: (r) => setPendingDelete({ kind: "province", id: r.id, name: r.name }),
        getCoord: (r, key) => r[key],
        nameColumn: {
          key: "name",
          header: t("admin.locationsPanel.province"),
          align: "center",
          className: locationTableColumnClass("name", {
            lon: provinces.some((r) => r.lon != null && r.lon !== ""),
            lat: provinces.some((r) => r.lat != null && r.lat !== ""),
            phone: false,
            mobilePhone: hasPhoneCode(provinces),
          }),
          render: (r: IranProvince) => (
            <button
              type="button"
              title={r.name}
              onClick={(e) => {
                e.stopPropagation();
                openCities(r);
              }}
              className={`mx-auto max-lg:block max-lg:w-full cursor-pointer text-center font-dana text-orange-300 transition-colors hover:text-orange-200 hover:underline ${LOCATION_DESKTOP_NAME_TEXT_CLASS}`}
            >
              {r.name}
            </button>
          ),
        },
      }),
    [provinces, t]
  );

  const cityColumns = useMemo(
    () =>
      buildLocationTableColumns({
        t,
        rows: cities,
        showPhone: false,
        showEnNameOnMobile: true,
        onEdit: (r) => setFormOverlay({ mode: "edit", kind: "city", item: r }),
        onDelete: (r) => setPendingDelete({ kind: "city", id: r.id, name: r.name }),
        getCoord: (r, key) => r[key],
        nameColumn: {
          key: "name",
          header: t("admin.locationName"),
          align: "center",
          className: locationTableColumnClass("name", {
            lon: cities.some((r) => r.lon != null && r.lon !== ""),
            lat: cities.some((r) => r.lat != null && r.lat !== ""),
            phone: false,
            mobileEnName: true,
          }),
          render: (r: IranCity) => (
            <button
              type="button"
              title={r.name}
              onClick={(e) => {
                e.stopPropagation();
                setFormOverlay({ mode: "edit", kind: "city", item: r });
              }}
              className={`mx-auto max-lg:block max-lg:w-full cursor-pointer text-center font-dana text-orange-300 transition-colors hover:text-orange-200 hover:underline ${LOCATION_DESKTOP_NAME_TEXT_CLASS}`}
            >
              {r.name}
            </button>
          ),
        },
      }),
    [cities, t]
  );

  function closeForm() {
    setFormOverlay(null);
  }

  const deletePending = deleteProvince.isPending || deleteCity.isPending;

  async function confirmDelete() {
    if (!pendingDelete) return;
    try {
      if (pendingDelete.kind === "province") {
        await deleteProvince.mutateAsync(pendingDelete.id);
      } else {
        await deleteCity.mutateAsync(pendingDelete.id);
      }
      setPendingDelete(null);
    } catch {
      // خطا بسته نمی شود تا کاربر دوباره تلاش کند
    }
  }

  const deleteConfirm = pendingDelete ? (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={() => setPendingDelete(null)}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="mb-4 text-sm font-dana text-zinc-700 dark:text-zinc-200">
          {t("admin.locationsPanel.deleteConfirm", { name: pendingDelete.name })}
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setPendingDelete(null)}
            className={ADMIN_SECONDARY_ACTION_CLASS}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            disabled={deletePending}
            onClick={confirmDelete}
            className="rounded-xl bg-red-500 px-4 py-2 text-sm font-dana-demibold text-white transition-colors hover:bg-red-600 disabled:opacity-50"
          >
            {deletePending ? "..." : t("common.confirm")}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  function openCities(province: IranProvince) {
    setSelectedProvince(province);
    setView("cities");
    setSearchQuery("");
    setFormOverlay(null);
  }

  function backToProvinces() {
    setView("provinces");
    setSelectedProvince(null);
    setSearchQuery("");
    setFormOverlay(null);
  }

  if (formOverlay) {
    const isProvince = formOverlay.kind === "province";
    return (
      <div className={ADMIN_PANEL_FADE_OVERLAY_CLASS}>
        <AdminLocationFormPanel
          kind={formOverlay.kind}
          mode={formOverlay.mode}
          initial={
            formOverlay.mode === "edit" ? formOverlay.item : undefined
          }
          provinceId={
            !isProvince ? selectedProvince?.id : undefined
          }
          provinceName={
            !isProvince ? selectedProvince?.name : undefined
          }
          onBack={closeForm}
          onSaved={closeForm}
        />
      </div>
    );
  }

  if (view === "cities" && selectedProvince) {
    const citiesInitialLoading = citiesLoading && cities.length === 0;

    if (citiesError) {
      return (
        <div className="space-y-3">
          <p className="font-dana text-red-500">{t("common.error")}</p>
          <button
            type="button"
            onClick={() => refetchCities()}
            className="text-sm font-dana text-orange-300 hover:underline"
          >
            {t("common.retry")}
          </button>
        </div>
      );
    }

    return (
      <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
        <div className="flex shrink-0 items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h2 className="font-morabba-medium text-lg text-zinc-700 dark:text-white">
              {/* موبایل: فقط نام استان بدون پیشوند «استان»؛ دسکتاپ: «شهرهای {province}» */}
              <span className="lg:hidden">
                {selectedProvince.name.replace(/^استان\s+/, "")}
              </span>
              <span className="hidden lg:inline">
                {t("admin.locationsPanel.citiesTitle", {
                  province: selectedProvince.name,
                })}
              </span>
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2" dir="ltr">
            <button
              type="button"
              onClick={backToProvinces}
              className={ADMIN_USER_SECONDARY_ACTION_CLASS}
            >
              <AdminBackIcon />
              <span>{t("common.back")}</span>
            </button>
            <button
              type="button"
              onClick={() => setFormOverlay({ mode: "create", kind: "city" })}
              className={ADMIN_SECONDARY_ACTION_CLASS}
            >
              <Icon name="plus" className="h-4 w-4 shrink-0" />
              <span className="lg:hidden">{t("common.add")}</span>
              <span className="hidden lg:inline">
                {t("admin.locationsPanel.addCity")}
              </span>
            </button>
          </div>
        </div>
        <AdminPanelSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder={t("admin.locationsPanel.searchCities")}
        />
        {citiesInitialLoading ? (
          <AdminLoadingState />
        ) : (
          <AdminListWithScrollbarRail
            contentKey={`cities-${selectedProvince.id}-${deferredSearch}-${cities.length}-${dir}`}
            snapOnMobile
          >
            <DataTable
              columns={cityColumns}
              data={cities}
              emptyMessage={t("common.noData")}
              wrapperClassName="min-w-0 rounded-none border-0"
              tableClassName={LOCATIONS_TABLE_CLASS}
              scrollable={false}
              stickyHeader
              compact
              dir={dir}
            />
          </AdminListWithScrollbarRail>
        )}
        {deleteConfirm}
      </div>
    );
  }

  const provincesInitialLoading = provincesLoading && provinces.length === 0;

  if (provincesError) {
    return (
      <div className="space-y-3">
        <p className="font-dana text-red-500">{t("common.error")}</p>
        <button
          type="button"
          onClick={() => refetchProvinces()}
          className="text-sm font-dana text-orange-300 hover:underline"
        >
          {t("common.retry")}
        </button>
      </div>
    );
  }

  return (
    <div className={`${ADMIN_SIDEBAR_MATCH_STACK_CLASS} ${ADMIN_MOBILE_FIXED_VIEW_CLASS}`}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">
          {t("admin.locationsPanel.title")}
        </h2>
        <button
          type="button"
          onClick={() => setFormOverlay({ mode: "create", kind: "province" })}
          className={ADMIN_SECONDARY_ACTION_CLASS}
        >
          <Icon name="plus" className="h-4 w-4 shrink-0" />
          <span>{t("admin.locationsPanel.addProvince")}</span>
        </button>
      </div>
      <AdminPanelSearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={t("admin.locationsPanel.searchProvinces")}
      />
      {provincesInitialLoading ? (
        <AdminLoadingState />
      ) : (
        <AdminListWithScrollbarRail
          contentKey={`provinces-${deferredSearch}-${provinces.length}-${dir}`}
          snapOnMobile
        >
          <DataTable
            columns={provinceColumns}
            data={provinces}
            emptyMessage={t("common.noData")}
            wrapperClassName="min-w-0 rounded-none border-0"
            tableClassName={LOCATIONS_TABLE_CLASS}
            scrollable={false}
            stickyHeader
            compact
            dir={dir}
          />
        </AdminListWithScrollbarRail>
      )}
      {deleteConfirm}
    </div>
  );
}
