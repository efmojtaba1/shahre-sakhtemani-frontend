import { NextResponse } from "next/server";
import {
  fetchNeshanDirection,
  getFirstRouteLegSummary,
  getFirstRouteOverviewPolyline,
  type NeshanLatLng,
} from "@/lib/neshan-service";
import {
  DEFAULT_STORE_LOCATION,
  readStoreLocation,
  type GroupedSettings,
} from "@/lib/store-location";

const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

/** سقف مصرف کلید سرویس: هر IP دقیقه‌ای ۲۰ درخواست */
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 60_000;
const rateHits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = rateHits.get(key);
  if (!entry || entry.resetAt <= now) {
    rateHits.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX;
}

function parsePoint(raw: string | null): NeshanLatLng | null {
  if (!raw) return null;
  const [latRaw, lngRaw] = raw.split(",");
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** موقعیت فروشگاه از تنظیمات عمومی (کش ۵ دقیقه‌ای؛ مقصد هرگز از کلاینت گرفته نمی‌شود) */
async function getStoreLocation(): Promise<NeshanLatLng> {
  try {
    const res = await fetch(`${BACKEND}/api/shop/settings`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return DEFAULT_STORE_LOCATION;
    const json = (await res.json()) as { data?: GroupedSettings };
    return readStoreLocation(json.data);
  } catch {
    return DEFAULT_STORE_LOCATION;
  }
}

/**
 * مسیریابی عمومی برای نقشه فوتر.
 * فقط مبدأ از کلاینت می‌آید و مقصد همیشه موقعیت فروشگاه است تا کلید سرویس
 * نشان برای مسیریابی دلخواه مصرف نشود.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = parsePoint(searchParams.get("origin"));
  if (!origin) {
    return NextResponse.json({ error: "INVALID_ORIGIN" }, { status: 400 });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const store = await getStoreLocation();
  try {
    const data = await fetchNeshanDirection(origin, store, "car");
    const polyline = getFirstRouteOverviewPolyline(data);
    if (!polyline) {
      return NextResponse.json({ error: "ROUTE_NOT_FOUND" }, { status: 404 });
    }
    const summary = getFirstRouteLegSummary(data);
    return NextResponse.json({
      data: {
        polyline,
        distanceText: summary?.distanceText ?? "",
        durationText: summary?.durationText ?? "",
      },
    });
  } catch {
    return NextResponse.json({ error: "DIRECTION_FAILED" }, { status: 502 });
  }
}
