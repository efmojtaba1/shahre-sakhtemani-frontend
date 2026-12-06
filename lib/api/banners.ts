import { serverApi } from "@/lib/api/server";
import type { Banner, BannerType } from "@/types/models";

/**
 * بنرهای فعال فروشگاه از بک‌اند (کش ISR).
 * type نامشخص = همه انواع؛ برای هر اسلات همان نوع را بگیرید.
 */
export async function fetchBanners(
  type?: BannerType,
  revalidate = 120
): Promise<Banner[]> {
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  const res = await serverApi<{ data: Banner[] }>(`/shop/banners${query}`, revalidate);
  return res?.data ?? [];
}
