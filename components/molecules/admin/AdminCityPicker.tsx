"use client";

import { useMemo } from "react";
import { SearchableSelect } from "@/components/molecules/SearchableSelect";
import { useLocale } from "@/components/providers/LocaleProvider";
import { useAdminCities, useAdminProvinces } from "@/hooks/queries/use-admin-shipping";
import { ADMIN_FORM_LABEL_CLASS } from "@/lib/admin-form-label-styles";

/** کلاس پیش‌فرض فیلد — فرم‌های فشرده می‌توانند کلاس هم‌ارتفاع خودشان را بدهند */
const DEFAULT_SELECT_CLASS =
  "h-10 w-full cursor-text rounded-xl border border-zinc-300 bg-white ps-3 pe-9 text-sm font-dana text-zinc-700 outline-none transition-all placeholder:text-gray-400 focus:border-orange-300 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white";

/**
 * انتخاب شهر با تایپ و جستجو — همان تجربهٔ فیلد شهر در فرم ایجاد کاربر:
 * کلیک روی فیلد یا فلش انتهای آن لیست را باز می‌کند و تایپ نام شهر هم فیلتر می‌کند.
 * نام استان در `searchText` هر گزینه می‌آید تا جستجو با نام استان هم نتیجه بدهد
 * (شهرهای هم‌نام در استان‌های مختلف از هم قابل تفکیک می‌شوند).
 */
export function AdminCityPicker({
  label,
  value,
  onChange,
  disabled,
  selectClassName,
}: {
  label: string;
  value: number | null;
  onChange: (cityId: number | null) => void;
  disabled?: boolean;
  /** کلاس فیلد — برای هم‌ارتفاع شدن با فیلدهای فرم میزبان */
  selectClassName?: string;
}) {
  const { t } = useLocale();
  const { data: provinces = [] } = useAdminProvinces();
  const { data: cities = [] } = useAdminCities();

  const options = useMemo(() => {
    const provinceName = new Map(provinces.map((province) => [province.id, province.name]));
    return cities.map((city) => {
      const province = city.province_id ? provinceName.get(city.province_id) : undefined;
      return {
        id: city.id,
        name: city.name,
        searchText: province ? `${city.name} ${province}` : city.name,
      };
    });
  }, [cities, provinces]);

  const selectedCity = cities.find((city) => city.id === value);

  return (
    <SearchableSelect
      label={label}
      hideLabel={label.trim() === ""}
      placeholder={t("admin.shipping.cityPlaceholder")}
      searchPlaceholder={t("admin.shipping.cityPlaceholder")}
      options={options}
      value={selectedCity?.name ?? ""}
      selectedId={value}
      onChange={(_name, id) => onChange(typeof id === "number" ? id : null)}
      disabled={disabled}
      clearOnEmpty
      fieldClassName={selectClassName ?? DEFAULT_SELECT_CLASS}
      /* برچسب از فایل مشترک تا با برچسب <Input> و بقیهٔ فیلدهای فرم هم‌اندازه باشد */
      labelClassName={ADMIN_FORM_LABEL_CLASS}
    />
  );
}
