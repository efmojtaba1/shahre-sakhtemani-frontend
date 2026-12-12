import { NextResponse } from "next/server";
import {
  getNeshanRouteOrigin,
  getNeshanServiceApiKey,
} from "@/lib/neshan-service";
import { getNeshanWebMapKey } from "@/lib/neshan-env";

/**
 * تنظیمات نقشه نشان برای کلاینت (کلید وب از سرور خوانده می‌شود).
 *
 * بدون گارد ادمین: کوکی نشست httpOnly فقط برای دامنهٔ API ست می‌شود و به
 * Route Handler هم‌مبدأ دامنهٔ سایت نمی‌رسد (گارد با کوکی همیشه 401 می‌داد،
 * حتی برای سوپرادمین). دادهٔ این پاسخ هم عمومی است: کلید وب نشان در مرورگر
 * استفاده می‌شود، مبدا مسیر یک مختصات ثابت و hasServiceKey یک boolean.
 * گارد مسیر `direction` که کلید سرویس را مصرف می‌کند سر جایش می‌ماند.
 */
export async function GET() {
  const webKey = getNeshanWebMapKey() ?? "";

  return NextResponse.json({
    webKey,
    hasServiceKey: Boolean(getNeshanServiceApiKey()),
    routeOrigin: getNeshanRouteOrigin(),
  });
}
