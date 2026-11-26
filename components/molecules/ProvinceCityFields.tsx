"use client";

import { useEffect, useState, type ReactNode } from "react";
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
  trailingFieldClassName?: string;
  menuVariant?: "combobox" | "panel";
  /** فیلد سوم در همان ردیف (مثلا‌ً کد پستی) */
  trailingField?: ReactNode;
  /** از این breakpoint به بالا استان/شهر (و فیلد سوم) در یک ردیف */
  rowBreakpoint?: "sm" | "lg";
  /** نمایش ستاره قرمز روی استان/شهر — فیلدهای اجباری */
  requiredStars?: boolean;
  /**
   * اجازهٔ تایپ نام شهر خارج از فهرست.
   * در فرم‌هایی که بک‌اند `city_id` می‌خواهد (ویرایش کاربر) باید false باشد؛
   * وگرنه نام تایپ‌شده شناسه ندارد و ذخیره با خطای «شهر» رد می‌شود.
   */
  cityAllowCustom?: boolean;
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
  trailingFieldClassName = "",
  menuVariant,
  trailingField,
  rowBreakpoint = "sm",
  requiredStars = true,
  cityAllowCustom = true,
}: ProvinceCityFieldsProps) {
  const { t, locale } = useLocale();
  const [provinces, setProvinces] = useState<IranProvince[]>([]);
  const [cities, setCities] = useState<IranCity[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState(true);
  const [loadingCities, setLoadingCities] = useState(Boolean(value.provinceId));

  // شروع مجدد واکشی استان‌ها با تغییر زبان — adjust-state-during-render (بجای setState همگام در effect)
  const [prevLocale, setPrevLocale] = useState(locale);
  if (locale !== prevLocale) {
    setPrevLocale(locale);
    setLoadingProvinces(true);
  }

  useEffect(() => {
    let cancelled = false;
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

  // خالی‌کردن شهرها (استان پاک شد) یا نمایش اسپینر (استان/زبان عوض شد) —
  // adjust-state-during-render (بجای setState همگام در effect)
  const [prevCitySync, setPrevCitySync] = useState({ provinceId: value.provinceId, locale });
  if (prevCitySync.provinceId !== value.provinceId || prevCitySync.locale !== locale) {
    setPrevCitySync({ provinceId: value.provinceId, locale });
    if (!value.provinceId) {
      setCities([]);
    } else {
      setLoadingCities(true);
    }
  }

  useEffect(() => {
    if (!value.provinceId) return;
    fetchCities(value.provinceId, undefined, locale)
      .then((data) => setCities(data))
      .catch(() => setCities([]))
      .finally(() => setLoadingCities(false));
  }, [value.provinceId, locale]);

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
      className={`grid grid-cols-1 items-start ${className || "gap-4"} ${rowGridClass}`.trim()}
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
        allowCustom={cityAllowCustom}
        disabled={disabled || !value.provinceId}
        loading={loadingCities}
        error={cityError}
        inlineError={inlineErrors}
        onErrorDismiss={onCityErrorDismiss}
        required={requiredStars}
      />
      {trailingFieldClassName ? (
        <div className={trailingFieldClassName}>{trailingField}</div>
      ) : (
        trailingField
      )}
    </div>
  );
}
