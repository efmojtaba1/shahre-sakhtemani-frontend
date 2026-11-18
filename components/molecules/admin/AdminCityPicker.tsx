"use client";

import { useMemo } from "react";
import { useAdminCities, useAdminProvinces } from "@/hooks/queries/use-admin-shipping";

export function AdminCityPicker({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number | null;
  onChange: (cityId: number | null) => void;
  disabled?: boolean;
}) {
  const { data: provinces = [] } = useAdminProvinces();
  const { data: cities = [] } = useAdminCities();

  const groups = useMemo(
    () =>
      provinces.map((province) => ({
        id: province.id,
        name: province.name,
        cities: cities.filter((city) => city.province_id === province.id),
      })),
    [provinces, cities]
  );

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-dana text-zinc-500 dark:text-zinc-400">{label}</span>
      <select
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        className="h-10 rounded-xl border border-zinc-300 bg-white px-3 text-sm font-dana text-zinc-700 outline-none focus:border-orange-300 disabled:opacity-60 dark:border-zinc-600 dark:bg-zinc-800 dark:text-white"
      >
        <option value="">انتخاب شهر</option>
        {groups.map((group) => (
          <optgroup key={group.id} label={group.name}>
            {group.cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
