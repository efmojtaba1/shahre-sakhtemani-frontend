import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/**
 * On-demand cache revalidation — بعد از هر دیپلوی بک‌اند یا تغییر محتوا یک
 * ضربه بزن تا همهٔ داده‌های کش‌شدهٔ بک‌اند (تگ backend: محصولات، دسته‌ها،
 * sitemap و صفحات ISR وابسته) تازه شوند:
 *   curl "https://www.shahrsakhtemani.ir/api/revalidate?secret=..."
 * SECRET را در Vercel روی REVALIDATE_SECRET ست کن (پیش‌فرض فقط برای dev).
 */
const SECRET = process.env.REVALIDATE_SECRET ?? "shahre-sk-dev-revalidate";

export async function GET(req: NextRequest) {
  const secret = req.nextUrl.searchParams.get("secret");
  if (secret !== SECRET) {
    return NextResponse.json({ message: "forbidden" }, { status: 403 });
  }
  revalidateTag("backend", { expire: 0 });
  return NextResponse.json({
    revalidated: true,
    tag: "backend",
    time: new Date().toISOString(),
  });
}
