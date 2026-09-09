import { readFileSync, writeFileSync } from "fs";
import path from "path";
import type { IranCity, IranProvince } from "@/lib/iran-locations/types";
import {
  persianPlaceNameToArabic,
  provinceArabicName,
} from "@/lib/iran-locations/persian-to-arabic-place-name";
import {
  loadIranLocationsFromDatabase,
  persistIranLocationsToDatabase,
} from "@/lib/server/iran-locations-db";
import { isDatabaseEnabled } from "@/lib/prisma";

const DATA_DIR = path.join(process.cwd(), "public/Provine_City");

let provinces: IranProvince[] | null = null;
let cities: IranCity[] | null = null;
let loadPromise: Promise<void> | null = null;

function normalizeSearch(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, " ");
}

function loadFromFiles() {
  const rawProvinces = JSON.parse(
    readFileSync(path.join(DATA_DIR, "provinces.json"), "utf8")
  ) as Record<
    string,
    {
      id: number;
      name: string;
      en_name?: string | null;
      ar_name?: string | null;
      phone_code?: number;
      lat?: string | number | null;
      lon?: string | number | null;
    }
  >;

  const parsedProvinces = Object.values(rawProvinces)
    .map((p) => ({
      id: p.id,
      name: p.name,
      en_name: p.en_name?.toString().trim() || undefined,
      ar_name:
        p.ar_name?.toString().trim() ||
        provinceArabicName(p.id, p.name),
      phone_code: p.phone_code,
      lat: p.lat == null || p.lat === "" ? undefined : p.lat,
      lon: p.lon == null || p.lon === "" ? undefined : p.lon,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));

  const rawCities = JSON.parse(
    readFileSync(path.join(DATA_DIR, "cities.json"), "utf8")
  ) as Record<
    string,
    {
      id: number;
      province_id: number;
      name: string;
      en_name?: string | null;
      ar_name?: string | null;
      is_county?: boolean;
      lat?: string | number | null;
      lon?: string | number | null;
    }
  >;

  const parsedCities = Object.entries(rawCities).map(([, c]) => ({
    id: c.id,
    province_id: c.province_id,
    name: c.name,
    en_name: c.en_name?.toString().trim() || undefined,
    ar_name:
      c.ar_name?.toString().trim() || persianPlaceNameToArabic(c.name),
    is_county: c.is_county,
    lat: c.lat == null || c.lat === "" ? undefined : c.lat,
    lon: c.lon == null || c.lon === "" ? undefined : c.lon,
  }));

  provinces = parsedProvinces;
  cities = parsedCities;
}

type JsonRecord = Record<string, Record<string, unknown>>;

function nextJsonObjectKey(raw: JsonRecord): string {
  const numeric = Object.keys(raw)
    .map((k) => (/^\d+$/.test(k) ? Number(k) : Number.NaN))
    .filter((n) => Number.isFinite(n));
  if (numeric.length === 0) return "0";
  return String(Math.max(...numeric) + 1);
}

function findJsonKeyById(raw: JsonRecord, id: number): string | undefined {
  return Object.keys(raw).find((k) => Number(raw[k]?.id) === id);
}

function persistLocationsToDisk() {
  const provinceList = requireProvinces();
  const cityList = requireCities();

  const provincesPath = path.join(DATA_DIR, "provinces.json");
  const citiesPath = path.join(DATA_DIR, "cities.json");

  const rawProvinces = JSON.parse(
    readFileSync(provincesPath, "utf8")
  ) as JsonRecord;

  for (const p of provinceList) {
    const key = findJsonKeyById(rawProvinces, p.id) ?? nextJsonObjectKey(rawProvinces);
    rawProvinces[key] = {
      ...(rawProvinces[key] ?? {}),
      id: p.id,
      name: p.name,
      en_name: p.en_name ?? null,
      ar_name: p.ar_name ?? null,
      phone_code: p.phone_code ?? null,
      lat: p.lat ?? null,
      lon: p.lon ?? null,
    };
  }
  writeFileSync(
    provincesPath,
    `${JSON.stringify(rawProvinces, null, 2)}\n`,
    "utf8"
  );

  const rawCities = JSON.parse(readFileSync(citiesPath, "utf8")) as JsonRecord;

  for (const c of cityList) {
    const key = findJsonKeyById(rawCities, c.id) ?? nextJsonObjectKey(rawCities);
    const prev = rawCities[key];
    rawCities[key] = {
      ...(prev ?? {}),
      id: c.id,
      province_id: c.province_id,
      county_id:
        typeof prev?.county_id === "number"
          ? prev.county_id
          : c.is_county
            ? c.id
            : 0,
      name: c.name,
      en_name: c.en_name ?? null,
      ar_name: c.ar_name ?? null,
      is_county: c.is_county ?? false,
      lat: c.lat ?? null,
      lon: c.lon ?? null,
    };
  }
  writeFileSync(citiesPath, `${JSON.stringify(rawCities, null, 2)}\n`, "utf8");
}

async function persistLocations(): Promise<void> {
  const provinceList = requireProvinces();
  const cityList = requireCities();

  if (isDatabaseEnabled()) {
    try {
      await persistIranLocationsToDatabase(provinceList, cityList);
      return;
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message === "location_tables_missing" ||
          error.message.includes("P2021"))
      ) {
        throw new Error("location_tables_missing");
      }
      throw error;
    }
  }

  if (process.env.VERCEL === "1") {
    throw new Error("location_persist_readonly");
  }

  persistLocationsToDisk();
}

export async function ensureIranLocationStore(): Promise<void> {
  if (provinces && cities) return;
  if (loadPromise) {
    await loadPromise;
    return;
  }

  loadPromise = (async () => {
    if (isDatabaseEnabled()) {
      try {
        const data = await loadIranLocationsFromDatabase();
        provinces = data.provinces;
        cities = data.cities;
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : "";
        if (
          message === "location_tables_missing" ||
          (error instanceof Error && error.message.includes("P2021"))
        ) {
          loadFromFiles();
          return;
        }
        throw error;
      }
    }
    loadFromFiles();
  })();

  await loadPromise;
}

function requireProvinces(): IranProvince[] {
  if (!provinces) throw new Error("location_store_provinces_unavailable");
  return provinces;
}

function requireCities(): IranCity[] {
  if (!cities) throw new Error("location_store_cities_unavailable");
  return cities;
}

export async function getIranProvincesData(): Promise<IranProvince[]> {
  await ensureIranLocationStore();
  return provinces!;
}

export async function getIranCitiesData(): Promise<IranCity[]> {
  await ensureIranLocationStore();
  return cities!;
}

function normalizeCoord(
  value: string | number | null | undefined
): string | number | undefined {
  if (value == null || value === "") return undefined;
  if (typeof value === "number") return value;
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : trimmed;
}

function nextId(items: { id: number }[]): number {
  if (items.length === 0) return 1;
  return Math.max(...items.map((i) => i.id)) + 1;
}

export async function listAdminProvinces(query?: string): Promise<IranProvince[]> {
  const all = await getIranProvincesData();
  if (!query?.trim()) return [...all];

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

export async function listAdminCities(
  provinceId: number,
  query?: string
): Promise<IranCity[]> {
  const filtered = (await getIranCitiesData())
    .filter((c) => c.province_id === provinceId)
    .sort((a, b) => a.name.localeCompare(b.name, "fa"));

  if (!query?.trim()) return filtered;

  const q = normalizeSearch(query);
  return filtered.filter((c) => {
    const haystack = [
      c.name,
      c.en_name,
      c.ar_name,
      c.lat != null ? String(c.lat) : "",
      c.lon != null ? String(c.lon) : "",
    ]
      .filter(Boolean)
      .join(" ");
    return normalizeSearch(haystack).includes(q);
  });
}

export async function getAdminProvince(id: number): Promise<IranProvince | null> {
  return (await getIranProvincesData()).find((p) => p.id === id) ?? null;
}

export async function createAdminProvince(input: {
  name: string;
  en_name?: string | null;
  ar_name?: string | null;
  phone_code?: number | null;
  lat?: string | number | null;
  lon?: string | number | null;
}): Promise<IranProvince> {
  await ensureIranLocationStore();
  const list = requireProvinces();
  requireCities();

  const name = input.name.trim();
  if (!name) throw new Error("name_required");

  const id = nextId(list);
  const row: IranProvince = {
    id,
    name,
    en_name: optionalText(input.en_name),
    ar_name: optionalText(input.ar_name) ?? provinceArabicName(id, name),
    phone_code:
      input.phone_code == null || Number.isNaN(Number(input.phone_code))
        ? undefined
        : Number(input.phone_code),
    lat: normalizeCoord(input.lat),
    lon: normalizeCoord(input.lon),
  };
  list.push(row);
  list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  await persistLocations();
  return row;
}

function optionalText(
  value: string | null | undefined
): string | undefined {
  if (value == null) return undefined;
  const trimmed = String(value).trim();
  return trimmed || undefined;
}

export async function updateAdminProvince(
  id: number,
  input: {
    name: string;
    en_name?: string | null;
    ar_name?: string | null;
    phone_code?: number | null;
    lat?: string | number | null;
    lon?: string | number | null;
  }
): Promise<IranProvince | null> {
  await ensureIranLocationStore();
  const list = requireProvinces();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return null;

  const name = input.name.trim();
  if (!name) throw new Error("name_required");

  const updated: IranProvince = {
    ...list[idx],
    name,
    en_name: optionalText(input.en_name),
    ar_name: optionalText(input.ar_name),
    phone_code:
      input.phone_code == null ? undefined : input.phone_code,
    lat: normalizeCoord(input.lat),
    lon: normalizeCoord(input.lon),
  };
  list[idx] = updated;
  list.sort((a, b) => a.name.localeCompare(b.name, "fa"));
  await persistLocations();
  return updated;
}

export async function deleteAdminProvince(id: number): Promise<boolean> {
  await ensureIranLocationStore();
  const list = requireProvinces();
  const idx = list.findIndex((p) => p.id === id);
  if (idx < 0) return false;
  list.splice(idx, 1);
  if (cities) {
    cities = cities.filter((c) => c.province_id !== id);
  }
  await persistLocations();
  return true;
}

export async function createAdminCity(input: {
  province_id: number;
  name: string;
  en_name?: string | null;
  ar_name?: string | null;
  is_county?: boolean;
  lat?: string | number | null;
  lon?: string | number | null;
}): Promise<IranCity> {
  await ensureIranLocationStore();
  const provinceList = requireProvinces();
  const cityList = requireCities();

  const name = input.name.trim();
  if (!name) throw new Error("name_required");
  if (!provinceList.some((p) => p.id === input.province_id)) {
    throw new Error("province_not_found");
  }

  const row: IranCity = {
    id: nextId(cityList),
    province_id: input.province_id,
    name,
    en_name: optionalText(input.en_name),
    ar_name: optionalText(input.ar_name) ?? persianPlaceNameToArabic(name),
    is_county: Boolean(input.is_county),
    lat: normalizeCoord(input.lat),
    lon: normalizeCoord(input.lon),
  };
  cityList.push(row);
  await persistLocations();
  return row;
}

export async function updateAdminCity(
  id: number,
  input: {
    name: string;
    en_name?: string | null;
    ar_name?: string | null;
    is_county?: boolean;
    lat?: string | number | null;
    lon?: string | number | null;
  }
): Promise<IranCity | null> {
  await ensureIranLocationStore();
  const list = requireCities();
  const idx = list.findIndex((c) => c.id === id);
  if (idx < 0) return null;

  const name = input.name.trim();
  if (!name) throw new Error("name_required");

  const updated: IranCity = {
    ...list[idx],
    name,
    en_name: optionalText(input.en_name),
    ar_name: optionalText(input.ar_name),
    is_county: Boolean(input.is_county),
    lat: normalizeCoord(input.lat),
    lon: normalizeCoord(input.lon),
  };
  list[idx] = updated;
  await persistLocations();
  return updated;
}

export async function deleteAdminCity(id: number): Promise<boolean> {
  await ensureIranLocationStore();
  const list = requireCities();
  const idx = list.findIndex((c) => c.id === id);
  if (idx < 0) return false;
  list.splice(idx, 1);
  await persistLocations();
  return true;
}

export async function initAdminLocationStore() {
  await ensureIranLocationStore();
}
