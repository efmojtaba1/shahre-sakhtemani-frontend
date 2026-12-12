"use client";

import { AdminLoadingState } from "@/components/molecules/dashboard/PanelLoadState";
import { useState } from "react";
import { Input } from "@/components/atoms/Input";
import { AdminTrilingualNameRow } from "@/components/molecules/admin/AdminTrilingualNameRow";
import { AdminBackIcon } from "@/components/atoms/icons/AdminBackIcon";
import { useLocale } from "@/components/providers/LocaleProvider";
import {
  useSaveAdminCity,
  useSaveAdminProvince,
} from "@/hooks/queries/use-admin-locations";
import {
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
  adminTableActionsRowClass,
} from "@/lib/admin-action-button-styles";
import {
  cityToFormValues,
  emptyLocationFormValues,
  parseOptionalCoord,
  parseOptionalPhone,
  provinceToFormValues,
  type LocationFormKind,
  type LocationFormValues,
} from "@/lib/iran-locations/location-form";
import {
  ADMIN_USER_CREATE_INNER_CLASS,
  ADMIN_USER_FORM_FILL_CLASS,
  ADMIN_USER_PANEL_CLASS,
  ADMIN_USER_SECONDARY_ACTION_CLASS,
} from "@/lib/admin-user-panel-layout";
import type { IranCity, IranProvince } from "@/lib/iran-locations/types";

export type AdminLocationFormMode = "create" | "edit";

interface AdminLocationFormPanelProps {
  kind: LocationFormKind;
  mode: AdminLocationFormMode;
  initial?: IranProvince | IranCity;
  provinceId?: number;
  provinceName?: string;
  onBack: () => void;
  onSaved: () => void;
}

function buildInitialValues(
  kind: LocationFormKind,
  mode: AdminLocationFormMode,
  initial?: IranProvince | IranCity
): LocationFormValues {
  if (mode === "edit" && initial) {
    return kind === "province"
      ? provinceToFormValues(initial as IranProvince)
      : cityToFormValues(initial as IranCity);
  }
  return emptyLocationFormValues();
}

export function AdminLocationFormPanel({
  kind,
  mode,
  initial,
  provinceId,
  provinceName,
  onBack,
  onSaved,
}: AdminLocationFormPanelProps) {
  const { t } = useLocale();
  const saveProvince = useSaveAdminProvince();
  const saveCity = useSaveAdminCity();
  const isPending = saveProvince.isPending || saveCity.isPending;

  const [values, setValues] = useState(() =>
    buildInitialValues(kind, mode, initial)
  );
  const [nameError, setNameError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const title =
    mode === "create"
      ? kind === "province"
        ? t("admin.locationsPanel.addProvince")
        : t("admin.locationsPanel.addCity")
      : kind === "province"
        ? t("admin.locationsPanel.editProvinceTitleFor", {
            name: (initial as IranProvince | undefined)?.name ?? "",
          })
        : t("admin.locationsPanel.editCityTitleFor", {
            name: (initial as IranCity | undefined)?.name ?? "",
          });

  function patchValues(patch: Partial<LocationFormValues>) {
    setValues((prev) => ({ ...prev, ...patch }));
    if (patch.name !== undefined && nameError) setNameError("");
    if (submitError) setSubmitError("");
  }

  async function handleSave() {
    setNameError("");
    setSubmitError("");
    const name = values.name.trim();
    if (!name) {
      setNameError(t("admin.locationsPanel.nameRequired"));
      return;
    }

    const sharedPayload = {
      name,
      en_name: values.en_name.trim() || null,
      lat: parseOptionalCoord(values.lat) ?? null,
      lon: parseOptionalCoord(values.lon) ?? null,
    };

    try {
      if (kind === "province") {
        await saveProvince.mutateAsync({
          ...sharedPayload,
          id: mode === "edit" && initial ? initial.id : undefined,
          phone_code: parseOptionalPhone(values.phone_code) ?? null,
        });
      } else {
        const pid =
          provinceId ??
          (initial as IranCity | undefined)?.province_id;
        if (pid == null) return;
        await saveCity.mutateAsync({
          ...sharedPayload,
          id: mode === "edit" && initial ? initial.id : undefined,
          province_id: pid,
          is_county: values.is_county,
        });
      }
      onSaved();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t("common.error"));
    }
  }

  return (
    <div className={ADMIN_USER_FORM_FILL_CLASS}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <h1 className="font-dana-demibold text-lg text-zinc-700 dark:text-white">
            {title}
          </h1>
          {kind === "city" && provinceName ? (
            <p className="text-xs font-dana text-gray-500">{provinceName}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onBack}
          className={ADMIN_USER_SECONDARY_ACTION_CLASS}
        >
          <AdminBackIcon />
          <span>{t("common.back")}</span>
        </button>
      </div>

      <div className={ADMIN_USER_PANEL_CLASS}>
        <div className={ADMIN_USER_CREATE_INNER_CLASS}>
          {submitError ? (
            <p className="shrink-0 text-sm font-dana text-red-500">
              {submitError}
            </p>
          ) : null}
          <div className="scroll-linear flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto lg:overscroll-contain">
            <AdminTrilingualNameRow
              values={{
                name: values.name,
                en_name: values.en_name,
              }}
              onChange={(patch) => patchValues(patch)}
              defaultEditing={mode === "create"}
              nameError={nameError || undefined}
              gridClassName={
                kind === "province" ? "sm:grid-cols-[1fr_1fr_2fr]" : undefined
              }
              trailing={
                kind === "province" ? (
                  <Input
                    label={t("admin.locationsPanel.phoneCode")}
                    value={values.phone_code}
                    dir="ltr"
                    inputMode="numeric"
                    fillHeight
                    onChange={(e) => patchValues({ phone_code: e.target.value })}
                  />
                ) : null
              }
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label={t("admin.locationsPanel.latitude")}
                value={values.lat}
                dir="ltr"
                inputMode="decimal"
                onChange={(e) => patchValues({ lat: e.target.value })}
              />
              <Input
                label={t("admin.locationsPanel.longitude")}
                value={values.lon}
                dir="ltr"
                inputMode="decimal"
                onChange={(e) => patchValues({ lon: e.target.value })}
              />
            </div>
            {kind === "city" ? (
              <label className="flex cursor-pointer items-center gap-2 font-dana-medium text-sm text-zinc-700 dark:text-white">
                <input
                  type="checkbox"
                  checked={values.is_county}
                  onChange={(e) =>
                    patchValues({ is_county: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-gray-300 text-orange-400 focus:ring-orange-300/30"
                />
                <span>{t("admin.locationsPanel.isCounty")}</span>
              </label>
            ) : null}
          </div>
          <div className={`mt-auto shrink-0 ${adminTableActionsRowClass(false)}`}>
            <button
              type="button"
              disabled={isPending}
              onClick={() => void handleSave()}
              className={`${ADMIN_ACTION_SUCCESS} admin-action-btn--grow min-w-[7rem]`}
            >
              {isPending ? <AdminLoadingState variant="dots" className="min-h-6" /> : t("common.save")}
            </button>
            <button
              type="button"
              onClick={onBack}
              className={`${ADMIN_ACTION_NEUTRAL} admin-action-btn--grow min-w-[7rem]`}
            >
              {t("common.cancel")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
