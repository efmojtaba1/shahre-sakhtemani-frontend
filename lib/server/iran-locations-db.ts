import { readFileSync } from "fs";
import path from "path";
import type { IranCity, IranProvince } from "@/lib/iran-locations/types";
import {
  persianPlaceNameToArabic,
  provinceArabicName,
} from "@/lib/iran-locations/persian-to-arabic-place-name";
import { Prisma } from "@prisma/client";
import { isDatabaseEnabled, prisma } from "@/lib/prisma";

function isMissingLocationTablesError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2021"
  );
}

const DATA_DIR = path.join(process.cwd(), "public/Provine_City");

function coordToString(
  value: string | number | null | undefined
): string | null {
  if (value == null || value === "") return null;
  return String(value);
}

function toProvince(row: {
  id: number;
  faName: string; // هماهنگ شده با اسکیمای جدید
  enName: string | null;
  arName: string | null;
  phoneCode: number | null;
  lat: string | null;
  lon: string | null;
}): IranProvince {
  return {
    id: row.id,
    name: row.faName, // نگاشت فیلد faName دیتابیس به ویژگی name در آبجکت لایبرری
    en_name: row.enName?.trim() || undefined,
    ar_name:
      row.arName?.trim() || provinceArabicName(row.id, row.faName) || undefined,
    phone_code: row.phoneCode || undefined,
    lat: row.lat || undefined,
    lon: row.lon || undefined,
  };
}

function toCity(row: {
  id: number;
  provinceId: number;
  faName: string; // هماهنگ شده با اسکیمای جدید
  enName: string | null;
  arName: string | null;
  isCounty: boolean;
  lat: string | null;
  lon: string | null;
}): IranCity {
  return {
    id: row.id,
    province_id: row.provinceId,
    name: row.faName, // نگاشت فیلد faName دیتابیس به ویژگی name در آبجکت لایبرری
    en_name: row.enName?.trim() || undefined,
    ar_name:
      row.arName?.trim() ||
      persianPlaceNameToArabic(row.faName) ||
      undefined,
    is_county: row.isCounty,
    lat: row.lat || undefined,
    lon: row.lon || undefined,
  };
}

function loadSeedFromJsonFiles(): {
  provinces: IranProvince[];
  cities: IranCity[];
} {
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

  const provinces = Object.values(rawProvinces)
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

  const cities = Object.values(rawCities).map((c) => ({
    id: c.id,
    province_id: c.province_id,
    name: c.name,
    en_name: c.en_name?.toString().trim() || undefined,
    ar_name: c.ar_name?.toString().trim() || persianPlaceNameToArabic(c.name),
    is_county: c.is_county,
    lat: c.lat == null || c.lat === "" ? undefined : c.lat,
    lon: c.lon == null || c.lon === "" ? undefined : c.lon,
  }));

  return { provinces, cities };
}

export async function seedIranLocationsFromJsonIfEmpty(): Promise<void> {
  if (!isDatabaseEnabled()) return;

  try {
    const count = await prisma.iranProvinceCatalog.count();
    if (count > 0) return;
  } catch (error) {
    if (isMissingLocationTablesError(error)) {
      throw new Error("location_tables_missing");
    }
    throw error;
  }

  const provincesJsonPath = path.join(DATA_DIR, "provinces.json");
  const citiesJsonPath = path.join(DATA_DIR, "cities.json");

  let provinces: any[] = [];
  let cities: any[] = [];

  try {
    const rawProvinces = JSON.parse(readFileSync(provincesJsonPath, "utf-8"));
    const rawCities = JSON.parse(readFileSync(citiesJsonPath, "utf-8"));

    provinces = rawProvinces && typeof rawProvinces === "object" ? Object.values(rawProvinces) : [];
    cities = rawCities && typeof rawCities === "object" ? Object.values(rawCities) : [];
  } catch (e) {
    console.error("[iran-locations-db] Failed to read JSON files", e);
    return;
  }

  console.log(
    `[iran-locations-db] Seeding ${provinces.length} provinces and ${cities.length} cities...`
  );

  // مپ کردن دقیق برای ساختار کمل‌کیس طبق اسکیمای فعلی پریزما
  const provinceDataToCreate = provinces
    .filter((p) => p && p.id)
    .map((p) => ({
      id: p.id,
      faName: p.name, // کاملاً منطبق با اسکیما
      enName: p.en_name ?? null,
      arName: p.ar_name ?? null,
      phoneCode: p.phone_code ? Number(p.phone_code) : null,
      lat: coordToString(p.lat),
      lon: coordToString(p.lon),
    }));

  const cityDataToCreate = cities
    .filter((c) => c && c.id)
    .map((c) => ({
      id: c.id,
      provinceId: c.province_id,
      faName: c.name, // کاملاً منطبق با اسکیما
      enName: c.en_name ?? null,
      arName: c.ar_name ?? null,
      isCounty: Boolean(c.is_county),
      lat: coordToString(c.lat),
      lon: coordToString(c.lon),
    }));

  await prisma.$transaction(async (tx) => {
    if (provinceDataToCreate.length > 0) {
      await tx.iranProvinceCatalog.createMany({
        data: provinceDataToCreate,
        skipDuplicates: true,
      });
    }

    if (cityDataToCreate.length > 0) {
      await tx.iranCityCatalog.createMany({
        data: cityDataToCreate,
        skipDuplicates: true,
      });
    }
  }, {
    timeout: 30000,
  });

  console.log("[iran-locations-db] Location tables seeded successfully.");
}

export async function loadIranLocationsFromDatabase(): Promise<{
  provinces: IranProvince[];
  cities: IranCity[];
}> {
  if (!isDatabaseEnabled()) {
    throw new Error("database_disabled");
  }

  await seedIranLocationsFromJsonIfEmpty();

  const [provinceRows, cityRows] = await Promise.all([
    prisma.iranProvinceCatalog.findMany({ orderBy: { faName: "asc" } }), // تصحیح متد سورت بر اساس فیلد جدید اسکیما
    prisma.iranCityCatalog.findMany(),
  ]);

  return {
    provinces: provinceRows.map(toProvince),
    cities: cityRows.map(toCity),
  };
}

export async function persistIranLocationsToDatabase(
  provinces: IranProvince[],
  cities: IranCity[]
): Promise<void> {
  if (!isDatabaseEnabled()) {
    throw new Error("database_disabled");
  }

  const provinceIds = provinces.map((p) => p.id);
  const cityIds = cities.map((c) => c.id);

  try {
    await prisma.$transaction(async (tx) => {
      for (const p of provinces) {
        await tx.iranProvinceCatalog.upsert({
          where: { id: p.id },
          create: {
            id: p.id,
            faName: p.name, // تصحیح فیلد به faName
            enName: p.en_name ?? null,
            arName: p.ar_name ?? null,
            phoneCode: p.phone_code == null ? null : Number(p.phone_code),
            lat: coordToString(p.lat),
            lon: coordToString(p.lon),
          },
          update: {
            faName: p.name, // تصحیح فیلد به faName
            enName: p.en_name ?? null,
            arName: p.ar_name ?? null,
            phoneCode: p.phone_code == null ? null : Number(p.phone_code),
            lat: coordToString(p.lat),
            lon: coordToString(p.lon),
          },
        });
      }

      await tx.iranProvinceCatalog.deleteMany({
        where: { id: { notIn: provinceIds.length ? provinceIds : [-1] } },
      });

      for (const c of cities) {
        await tx.iranCityCatalog.upsert({
          where: { id: c.id },
          create: {
            id: c.id,
            provinceId: c.province_id,
            faName: c.name, // تصحیح فیلد به faName
            enName: c.en_name ?? null,
            arName: c.ar_name ?? null,
            isCounty: Boolean(c.is_county),
            lat: coordToString(c.lat),
            lon: coordToString(c.lon),
          },
          update: {
            provinceId: c.province_id,
            faName: c.name, // تصحیح فیلد به faName
            enName: c.en_name ?? null,
            arName: c.ar_name ?? null,
            isCounty: Boolean(c.is_county),
            lat: coordToString(c.lat),
            lon: coordToString(c.lon),
          },
        });
      }

      await tx.iranCityCatalog.deleteMany({
        where: { id: { notIn: cityIds.length ? cityIds : [-1] } },
      });
    });
  } catch (error) {
    if (isMissingLocationTablesError(error)) {
      throw new Error("location_tables_missing");
    }
    throw error;
  }
}