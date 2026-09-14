import { NextResponse } from "next/server";
import {
  fetchNeshanDirection,
  type NeshanDirectionType,
} from "@/lib/neshan-service";
import { requireLaravelAdmin } from "@/lib/server/neshan-admin-guard";

function parseLatLngParam(value: string | null): { lat: number; lng: number } | null {
  if (!value?.trim()) return null;
  const parts = value.split(",").map((s) => Number(s.trim()));
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) return null;
  const [lat, lng] = parts;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
}

const DIRECTION_TYPES = new Set<NeshanDirectionType>([
  "car",
  "motorcycle",
  "bus",
  "bicycle",
  "pedestrian",
]);

/** پروکسی مسیریابی نشان برای پنل ادمین (کلید سرویس در سرور می‌ماند) */
export async function GET(request: Request) {
  const denied = await requireLaravelAdmin(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const origin = parseLatLngParam(searchParams.get("origin"));
  const destination = parseLatLngParam(searchParams.get("destination"));
  if (!origin || !destination) {
    return NextResponse.json(
      { error: "origin and destination required as lat,lng" },
      { status: 400 }
    );
  }

  const rawType = searchParams.get("type") ?? "car";
  const type = DIRECTION_TYPES.has(rawType as NeshanDirectionType)
    ? (rawType as NeshanDirectionType)
    : "car";

  try {
    const data = await fetchNeshanDirection(origin, destination, type);
    return NextResponse.json({ data });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Direction request failed";
    const status = message.includes("not configured") ? 503 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
