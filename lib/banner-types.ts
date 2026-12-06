import type { BannerType } from "@/types/models";

/** انواع بنر با برچسب فارسی — هم‌راستا با App\Enums\BannerType بک‌اند */
export const BANNER_TYPE_OPTIONS: { value: BannerType; label: string }[] = [
  { value: "main_slider", label: "اسلایدر اصلی صفحه نخست" },
  { value: "sidebar_top", label: "بنر بالای سایدبار" },
  { value: "middle_promo", label: "بنر تبلیغاتی وسط صفحه" },
  { value: "footer_banner", label: "بنر پیش‌فوتر" },
];

export function bannerTypeLabel(type: string | null | undefined): string {
  return BANNER_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? "—";
}
