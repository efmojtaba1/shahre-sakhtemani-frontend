"use client";

import { useEffect, useState } from "react";
import { getProvinces, getCities } from "@/lib/iran-locations";

/** Province/City cascading selects — data from public/Province_and_City (own files) */
export function ProvinceCitySelect({
  province,
  city,
  onProvince,
  onCity,
}: {
  province: string;
  city: string;
  onProvince: (name: string) => void;
  onCity: (name: string) => void;
}) {
  const [provinces, setProvinces] = useState<{ id: number; name: string }[]>([]);
  const [cities, setCities] = useState<{ id: number; name: string }[]>([]);
  const [provinceId, setProvinceId] = useState<number | null>(null);

  useEffect(() => {
    getProvinces().then(setProvinces);
  }, []);

  // when parent sets province by name (e.g. editing saved address) —
  // adjust-state-during-render؛ شرط provinceId === null خودش پایان‌دهنده است (بجای setState همگام در effect)
  if (provinces.length && province && provinceId === null) {
    const found = provinces.find((p) => p.name === province);
    if (found) setProvinceId(found.id);
  }

  useEffect(() => {
    if (provinceId) {
      getCities(provinceId).then(setCities);
    }
  }, [provinceId]);

  const selectCls =
    "h-12 w-full rounded-2xl bg-field px-4 text-sm text-ink outline-none";

  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="mb-2 block text-right text-sm text-ink-secondary">استان :</label>
        <select
          value={province}
          onChange={async (e) => {
            onProvince(e.target.value);
            const p = provinces.find((x) => x.name === e.target.value);
            if (p) {
              setProvinceId(p.id);
              const list = await getCities(p.id);
              setCities(list);
              onCity(list[0]?.name ?? "");
            }
          }}
          className={selectCls}
        >
          <option value="">انتخاب استان</option>
          {provinces.map((p) => (
            <option key={p.id} value={p.name}>{p.name}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-2 block text-right text-sm text-ink-secondary">شهر :</label>
        <select
          value={city}
          onChange={(e) => onCity(e.target.value)}
          className={selectCls}
          disabled={!provinceId}
        >
          <option value="">انتخاب شهر</option>
          {cities.map((c) => (
            <option key={c.id} value={c.name}>{c.name}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
