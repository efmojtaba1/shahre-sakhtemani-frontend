import { NextResponse } from "next/server";

const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

/** شهرهای یک استان — پروکسی بک‌اند + فیلتر اختیاری q */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const provinceId = searchParams.get("province_id");
  const q = searchParams.get("q")?.trim();
  const locale = searchParams.get("locale") ?? "fa";
  if (!provinceId || !/^\d+$/.test(provinceId)) {
    return NextResponse.json({ data: [] }, { status: 400 });
  }
  try {
    const res = await fetch(
      `${BACKEND}/api/shop/locations/provinces/${provinceId}/cities?locale=${encodeURIComponent(locale)}`,
      { headers: { Accept: "application/json" }, cache: "no-store" }
    );
    const body = (await res.json()) as unknown;
    const data = Array.isArray(body) ? body : [];
    const filtered = q
      ? data.filter((c) => (c.name ?? "").includes(q))
      : data;
    return NextResponse.json({ data: filtered });
  } catch {
    return NextResponse.json({ data: [] }, { status: 502 });
  }
}
