"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import type { ProvinceCityValue } from "@/lib/iran-locations/types";
import type { IranCity, IranProvince } from "@/lib/iran-locations/types";

interface ProvinceCityFieldsProps {
  value: ProvinceCityValue;
  onChange: (value: ProvinceCityValue) => void;
  provinceError?: string;
  cityError?: string;
  disabled?: boolean;
  inlineErrors?: boolean;
  onProvinceErrorDismiss?: () => void;
  onCityErrorDismiss?: () => void;
  className?: string;
  menuVariant?: "combobox" | "panel";
  /** فیلد سوم در همان ردیف (مثلا‌ً کد پستی) */
  trailingField?: ReactNode;
  /** از این breakpoint به بالا استان/شهر (و فیلد سوم) در یک ردیف */
  rowBreakpoint?: "sm" | "lg";
  /** نمایش ستاره قرمز روی استان/شهر — فیلدهای اجباری */
  requiredStars?: boolean;
}

async function fetchProvinces(q?: string, locale = "fa"): Promise<IranProvince[]> {
  const params = new URLSearchParams({ locale });
  if (q) params.set("q", q);
  const res = await fetch(`/api/locations/provinces?${params}`);
  const json = (await res.json()) as { data: IranProvince[] };
  return json.data ?? [];
}

async function fetchCities(
  provinceId: number,
  q?: string,
  locale = "fa"
): Promise<IranCity[]> {
  const params = new URLSearchParams({ province_id: String(provinceId), locale });
  if (q) params.set("q", q);
  const res = await fetch(`/api/locations/cities?${params}`);
  const json = (await res.json()) as { data: IranCity[] };
  return json.data ?? [];
}

/**
 * انتخاب استان و شهر با جستجو — شهر قابل تایپ دستی
 */
export function ProvinceCityFields({
  value,
  onChange,
  provinceError,
  cityError,
  disabled,
  inlineErrors = false,
  onProvinceErrorDismiss,
  onCityErrorDismiss,
  className = "",
  menuVariant,
  trailingField,
  rowBreakpoint = "sm",
  requiredStars = true,
}: ProvinceCityFieldsProps) {
  const { t, locale } = useLocale();
  const [provinces, setProvinces] = useState<IranProvince[]>([]);
  const [cities, setCities] = useState<IranCity[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingCities, setLoadingCities] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingProvinces(true);
    fetchProvinces(undefined, locale)
      .then((data) => {
        if (!cancelled) setProvinces(data);
      })
      .catch(() => {
        if (!cancelled) setProvinces([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingProvinces(false);
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const loadCities = useCallback(
    async (provinceId: number) => {
      setLoadingCities(true);
      try {
        const data = await fetchCities(provinceId, undefined, locale);
        setCities(data);
      } catch {
        setCities([]);
      } finally {
        setLoadingCities(false);
      }
    },
    [locale]
  );

  useEffect(() => {
    if (!value.provinceId) {
      setCities([]);
      return;
    }
    loadCities(value.provinceId);
  }, [value.provinceId, loadCities]);

  function onProvinceChange(name: string, id: number | string | null) {
    const provinceId = typeof id === "number" ? id : null;
    onChange({
      provinceId,
      provinceName: name,
      cityName: "",
      cityId: null,
    });
  }

  function onCityChange(name: string, id: number | string | null) {
    onChange({
      ...value,
      cityName: name,
      cityId: typeof id === "number" ? id : null,
    });
  }

  const rowGridClass =
    rowBreakpoint === "lg"
      ? trailingField
        ? "lg:grid-cols-3"
        : "lg:grid-cols-2"
      : trailingField
        ? "sm:grid-cols-3"
        : "sm:grid-cols-2";

  return (
    <div
      className={`grid grid-cols-1 items-start gap-4 ${rowGridClass} ${className}`.trim()}
    >
      <SearchableSelect
        menuVariant={menuVariant}
        label={t("address.province")}
        placeholder={t("address.provincePlaceholder")}
        searchPlaceholder={t("address.province")}
        options={provinces.map((p) => ({ id: p.id, name: p.name }))}
        value={value.provinceName}
        selectedId={value.provinceId}
        onChange={onProvinceChange}
        allowCustom={false}
        disabled={disabled}
        loading={loadingProvinces}
        error={provinceError}
        inlineError={inlineErrors}
        onErrorDismiss={onProvinceErrorDismiss}
        required={requiredStars}
      />
      <SearchableSelect
        menuVariant={menuVariant}
        label={t("address.city")}
        placeholder={
          value.provinceId
            ? t("address.cityPlaceholder")
            : t("address.selectProvinceFirst")
        }
        searchPlaceholder={t("address.cityPlaceholder")}
        options={cities.map((c) => ({ id: c.id, name: c.name }))}
        value={value.cityName}
        selectedId={value.cityId}
        onChange={onCityChange}
        allowCustom
        disabled={disabled || !value.provinceId}
        loading={loadingCities}
        error={cityError}
        inlineError={inlineErrors}
        onErrorDismiss={onCityErrorDismiss}
        required={requiredStars}
      />
      {trailingField}
    </div>
  );
}
