import { NextResponse } from "next/server";

/**
 * گارد ادمین برای Route Handlerهای Next — اعتبارسنجی واقعی با بک‌اند لاراول.
 * توکن Bearer درخواست را به /api/user/profile فوروارد می‌کند و is_admin را چک می‌کند
 * (resolveUserFromToken قدیمی Prisma/mock بود و با توکن Sanctum کار نمی‌کند).
 */
export async function requireLaravelAdmin(
  request: Request
): Promise<NextResponse | null> {
  const authHeader = request.headers.get("authorization") ?? "";
  const cookieHeader = request.headers.get("cookie") ?? "";
  const hasBearer = authHeader.toLowerCase().startsWith("bearer ");
  if (!hasBearer && !cookieHeader) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const backend =
    process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

  try {
    const res = await fetch(`${backend}/api/user/profile`, {
      headers: {
        ...(hasBearer ? { Authorization: authHeader } : { Cookie: cookieHeader }),
        Accept: "application/json",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    const json = (await res.json()) as {
      data?: { is_admin?: boolean };
      is_admin?: boolean;
    };
    const isAdmin = (json.data ?? json).is_admin === true;
    if (!isAdmin) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    return null; // مجاز
  } catch {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
}