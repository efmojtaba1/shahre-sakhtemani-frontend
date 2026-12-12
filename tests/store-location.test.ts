import { describe, expect, it } from "vitest";

import {
  DEFAULT_STORE_LOCATION,
  flattenSettings,
  formatCoordinate,
  isValidIranLocation,
  parseCoordinate,
  readStoreLocation,
  readStoreLocationSetting,
  storeLocationSettingsPayload,
  type GroupedSettings,
} from "@/lib/store-location";

const grouped: GroupedSettings = {
  contact: [
    { key: "store_address", value: "تهران" },
    { key: "store_latitude", value: "35.5" },
    { key: "store_longitude", value: 51.1 },
  ],
  general: [{ key: "site_name", value: { fa: "شهر ساختمانی" } }],
};

describe("flattenSettings", () => {
  it("flattens grouped rows into a key map", () => {
    expect(flattenSettings(grouped)).toMatchObject({
      store_address: "تهران",
      store_latitude: "35.5",
      store_longitude: 51.1,
    });
  });

  it("prefers current_value over value", () => {
    expect(
      flattenSettings({ contact: [{ key: "k", value: "old", current_value: "new" }] })
    ).toEqual({ k: "new" });
  });

  it("returns an empty map for null/garbage", () => {
    expect(flattenSettings(null)).toEqual({});
    expect(flattenSettings(undefined)).toEqual({});
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(flattenSettings({ x: "not-an-array" } as any)).toEqual({});
  });
});

describe("parseCoordinate", () => {
  it("accepts numbers and numeric strings", () => {
    expect(parseCoordinate(35.5)).toBe(35.5);
    expect(parseCoordinate(" 51.25 ")).toBe(51.25);
    expect(parseCoordinate("35,5")).toBe(35.5);
  });

  it("rejects empty and non-numeric values", () => {
    expect(parseCoordinate(null)).toBeNull();
    expect(parseCoordinate("")).toBeNull();
    expect(parseCoordinate("abc")).toBeNull();
    expect(parseCoordinate(Number.NaN)).toBeNull();
  });
});

describe("isValidIranLocation", () => {
  it("accepts points inside Iran", () => {
    expect(isValidIranLocation(35.48, 51.08)).toBe(true);
  });

  it("rejects points outside Iran", () => {
    expect(isValidIranLocation(0, 0)).toBe(false);
    expect(isValidIranLocation(51.38, 35.68)).toBe(false);
  });
});

describe("readStoreLocationSetting / readStoreLocation", () => {
  it("reads a valid stored location", () => {
    expect(readStoreLocationSetting(grouped)).toEqual({ lat: 35.5, lng: 51.1 });
  });

  it("returns null when not stored, but a default for the footer", () => {
    expect(readStoreLocationSetting(null)).toBeNull();
    expect(readStoreLocation(null)).toEqual(DEFAULT_STORE_LOCATION);
  });

  it("falls back to default when coordinates are invalid", () => {
    const invalid: GroupedSettings = {
      contact: [
        { key: "store_latitude", value: "0" },
        { key: "store_longitude", value: "0" },
      ],
    };
    expect(readStoreLocationSetting(invalid)).toBeNull();
    expect(readStoreLocation(invalid)).toEqual(DEFAULT_STORE_LOCATION);
  });
});

describe("storeLocationSettingsPayload", () => {
  it("builds the compat PATCH body with fixed precision", () => {
    expect(storeLocationSettingsPayload({ lat: 35.4843123, lng: 51.08 })).toEqual({
      settings: [
        { key: "store_latitude", value: "35.484312" },
        { key: "store_longitude", value: "51.080000" },
      ],
    });
  });

  it("formats coordinates to six decimals", () => {
    expect(formatCoordinate(35)).toBe("35.000000");
  });
});
