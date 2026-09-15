import { NextResponse } from "next/server";

const BACKEND =
  process.env.BACKEND_ORIGIN ?? "https://api.shahrsakhtemani.ir";

/** لیست استان‌ها — پروکسی از بک‌اند شهر ساختمانی (عمومی، تقویم فارسی) */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("locale") ?? "fa";
  try {
    const res = await fetch(
      `${BACKEND}/api/shop/locations/provinces?locale=${encodeURIComponent(locale)}`,
      { headers: { Accept: "application/json" }, cache: "no-store" }
    );
    const data = await res.json();
    return NextResponse.json({ data: Array.isArray(data) ? data : [] });
  } catch {
    return NextResponse.json({ data: [] }, { status: 502 });
  }
}
