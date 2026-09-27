import type { IranCity, IranProvince } from "@/lib/iran-locations/types";

export type LocationFormKind = "province" | "city";

export interface LocationFormValues {
  name: string;
  en_name: string;
  phone_code: string;
  lat: string;
  lon: string;
  is_county: boolean;
}

export function coordToInput(
  value: string | number | null | undefined
): string {
  if (value == null || value === "") return "";
  return String(value);
}

export function provinceToFormValues(p: IranProvince): LocationFormValues {
  return {
    name: p.name,
    en_name: p.en_name ?? "",
    phone_code: p.phone_code != null ? String(p.phone_code) : "",
    lat: coordToInput(p.lat),
    lon: coordToInput(p.lon),
    is_county: false,
  };
}

export function cityToFormValues(c: IranCity): LocationFormValues {
  return {
    name: c.name,
    en_name: c.en_name ?? "",
    phone_code: "",
    lat: coordToInput(c.lat),
    lon: coordToInput(c.lon),
    is_county: Boolean(c.is_county),
  };
}

export function emptyLocationFormValues(): LocationFormValues {
  return {
    name: "",
    en_name: "",
    phone_code: "",
    lat: "",
    lon: "",
    is_county: false,
  };
}

export function parseOptionalCoord(
  value: string
): string | number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : trimmed;
}

export function parseOptionalPhone(
  value: string
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  // کد استان رشته‌ست (ممکن است با صفر شروع شود مثل 021)
  return trimmed;
}
