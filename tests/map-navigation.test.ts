import { describe, expect, it } from "vitest";

import {
  buildAndroidIntentUrl,
  buildProviderNavigation,
  detectMapPlatform,
  googleMapsDirectionsUrl,
  neshanPointUrl,
  type MapPoint,
} from "@/lib/map-navigation";

const point: MapPoint = { lat: 35.4843, lng: 51.0829 };
const origin = "https://www.shahrsakhtemani.ir";

describe("detectMapPlatform", () => {
  it("detects android, ios and desktop", () => {
    expect(
      detectMapPlatform("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36")
    ).toBe("android");
    expect(
      detectMapPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")
    ).toBe("ios");
    expect(
      detectMapPlatform("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")
    ).toBe("other");
  });
});

describe("buildAndroidIntentUrl", () => {
  it("targets the app package and keeps a store fallback", () => {
    const url = buildAndroidIntentUrl(
      "https://nshn.ir/?lat=1&lng=2",
      "org.example.app",
      "https://site/go/app"
    );
    expect(url.startsWith("intent://nshn.ir/?lat=1&lng=2#Intent;")).toBe(true);
    expect(url).toContain("scheme=https");
    expect(url).toContain("package=org.example.app");
    expect(url).toContain(
      `S.browser_fallback_url=${encodeURIComponent("https://site/go/app")}`
    );
    expect(url.endsWith(";end")).toBe(true);
  });
});

describe("buildProviderNavigation", () => {
  it("builds an android intent for Balad with the install-page fallback", () => {
    const nav = buildProviderNavigation("balad", point, "android", origin);
    expect(nav.appUrl).toContain("package=ir.balad");
    expect(nav.appUrl).toContain(encodeURIComponent(`${origin}/go/balad`));
    expect(nav.storeUrl).toBe(`${origin}/go/balad`);
    expect(nav.webUrl).toBe(
      `https://maps.google.com/maps?daddr=${point.lat},${point.lng}`
    );
  });

  it("builds an android intent for Neshan pointing at nshn.ir", () => {
    const nav = buildProviderNavigation("neshan", point, "android", origin);
    expect(nav.appUrl).toContain("package=org.rajman.neshan.traffic.tehran.navigator");
    expect(nav.appUrl).toContain("nshn.ir");
  });

  it("uses the universal Google Maps directions link on desktop", () => {
    const nav = buildProviderNavigation("google", point, "other", origin);
    expect(nav.appUrl).toBe(googleMapsDirectionsUrl(point));
    expect(nav.appUrl).toContain(`destination=${point.lat},${point.lng}`);
  });

  it("uses the iOS scheme for Neshan", () => {
    const nav = buildProviderNavigation("neshan", point, "ios", origin);
    expect(nav.appUrl).toBe(
      `neshan://?destination=${point.lat},${point.lng}&vehicle=d`
    );
  });
});

describe("neshanPointUrl", () => {
  it("encodes lat/lng in the documented order", () => {
    expect(neshanPointUrl(point)).toBe(
      `https://nshn.ir/?lat=${point.lat}&lng=${point.lng}`
    );
  });
});
