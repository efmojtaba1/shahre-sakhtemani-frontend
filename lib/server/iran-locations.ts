import type { IranCity, IranProvince } from "@/lib/iran-locations/types";
import {
  ensureIranLocationStore,
  getIranCitiesData,
  getIranProvincesData,
} from "@/lib/server/admin-locations-store";

function normalizeSearch(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function listIranProvinces(query?: string): Promise<IranProvince[]> {
  await ensureIranLocationStore();
  const all = await getIranProvincesData();
  if (!query?.trim()) return all;

  const q = normalizeSearch(query);
  return all.filter((p) => {
    const haystack = [
      p.name,
      p.en_name,
      p.ar_name,
      p.phone_code != null ? String(p.phone_code) : "",
      p.lat != null ? String(p.lat) : "",
      p.lon != null ? String(p.lon) : "",
    ]
      .filter(Boolean)
      .join(" ");
    return normalizeSearch(haystack).includes(q);
  });
}

export async function listIranCities(
  provinceId: number,
  query?: string
): Promise<IranCity[]> {
  await ensureIranLocationStore();
  const filtered = (await getIranCitiesData())
    .filter((c) => c.province_id === provinceId)
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));

  if (!query?.trim()) return filtered;

  const q = normalizeSearch(query);
  return filtered.filter(
    (c) =>
      normalizeSearch(c.name).includes(q) ||
      (c.en_name && normalizeSearch(c.en_name).includes(q))
  );
}

/** @deprecated — از API استان‌های ادمین استفاده کنید */
export async function listIranLocationsForAdmin() {
  const provinces = await getIranProvincesData();
  return provinces.map((p) => ({
    id: p.id,
    name: p.name,
    type: "province" as const,
    parent: "ایران",
  }));
}
