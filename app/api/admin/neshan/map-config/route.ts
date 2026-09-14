import { NextResponse } from "next/server";
import {
  getNeshanRouteOrigin,
  getNeshanServiceApiKey,
} from "@/lib/neshan-service";
import { getNeshanWebMapKey } from "@/lib/neshan-env";
import { requireLaravelAdmin } from "@/lib/server/neshan-admin-guard";

/** تنظیمات نقشه نشان برای کلاینت (کلید وب از سرور خوانده می‌شود) */
export async function GET(request: Request) {
  const denied = await requireLaravelAdmin(request);
  if (denied) return denied;

  const webKey = getNeshanWebMapKey() ?? "";

  return NextResponse.json({
    webKey,
    hasServiceKey: Boolean(getNeshanServiceApiKey()),
    routeOrigin: getNeshanRouteOrigin(),
  });
}
