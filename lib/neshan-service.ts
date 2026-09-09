const NESHAN_DIRECTION_BASE = "https://api.neshan.org/v4/direction";

export type NeshanDirectionType = "car" | "motorcycle" | "bus" | "bicycle" | "pedestrian";

export interface NeshanLatLng {
  lat: number;
  lng: number;
}

export interface NeshanDirectionLeg {
  distance?: { value?: number; text?: string };
  duration?: { value?: number; text?: string };
}

export interface NeshanDirectionRoute {
  overview_polyline?: { points?: string };
  legs?: NeshanDirectionLeg[];
}

export interface NeshanDirectionResponse {
  routes?: NeshanDirectionRoute[];
}

function formatCoord(point: NeshanLatLng): string {
  return `${point.lat},${point.lng}`;
}

export { getNeshanWebMapKey, getNeshanRouteOrigin } from "@/lib/neshan-env";

/** کلید سرویس REST نشان (مسیریابی و …) — فقط سمت سرور */
export function getNeshanServiceApiKey(): string | null {
  const key = process.env.NESHAN_SERVICE_API_KEY?.trim();
  return key || null;
}

/** مسیریابی نشان v4 — همان الگوی Api-Key در هدر */
export async function fetchNeshanDirection(
  origin: NeshanLatLng,
  destination: NeshanLatLng,
  type: NeshanDirectionType = "car"
): Promise<NeshanDirectionResponse> {
  const apiKey = getNeshanServiceApiKey();
  if (!apiKey) {
    throw new Error("NESHAN_SERVICE_API_KEY is not configured");
  }

  const url = new URL(NESHAN_DIRECTION_BASE);
  url.searchParams.set("type", type);
  url.searchParams.set("origin", formatCoord(origin));
  url.searchParams.set("destination", formatCoord(destination));

  const res = await fetch(url.toString(), {
    headers: { "Api-Key": apiKey },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(
      `Neshan direction failed (${res.status})${body ? `: ${body.slice(0, 200)}` : ""}`
    );
  }

  return (await res.json()) as NeshanDirectionResponse;
}

export function getFirstRouteLegSummary(
  data: NeshanDirectionResponse
): { distanceText: string; durationText: string } | null {
  const leg = data.routes?.[0]?.legs?.[0];
  if (!leg?.distance?.text && !leg?.duration?.text) return null;
  return {
    distanceText: leg.distance?.text ?? "",
    durationText: leg.duration?.text ?? "",
  };
}

export function getFirstRouteOverviewPolyline(
  data: NeshanDirectionResponse
): string | null {
  return data.routes?.[0]?.overview_polyline?.points?.trim() || null;
}
