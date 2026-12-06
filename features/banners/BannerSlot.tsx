import Image from "next/image";
import Link from "next/link";
import { uploadedDisplayUrl } from "@/lib/shop/media-url";
import { resolvePublicImageDisplayUrl } from "@/lib/upload/display-url";
import type { Banner } from "@/types/models";

/** نسبت تصویر هر اسلات بنر فروشگاه */
const RATIO_CLASS: Record<string, string> = {
  sidebar_top: "aspect-[4/3]",
  middle_promo: "aspect-[5/1]",
  footer_banner: "aspect-[6/1]",
};

/**
 * اسلات بنر عمومی فروشگاه — تصویر + متن + دکمه، لینک‌دار.
 * اگر بنری از بک‌اند نیامده باشد هیچ چیز رندر نمی‌کند (چیدمان دست نمی‌خورد).
 */
export function BannerSlot({
  banners,
  className = "",
  compact = false,
}: {
  banners: Banner[];
  className?: string;
  compact?: boolean;
}) {
  if (!banners.length) return null;

  return (
    <div className={`space-y-3 ${className}`}>
      {banners.map((banner) => {
        const href = banner.button_link?.trim() || null;
        const image = banner.image_url
          ? resolvePublicImageDisplayUrl(uploadedDisplayUrl(banner.image_url))
          : null;

        const card = (
          <div
            className={`group relative overflow-hidden rounded-2xl bg-ink ${
              RATIO_CLASS[banner.type] ?? "aspect-[5/1]"
            }`}
          >
            {image && (
              <Image
                src={image}
                alt={banner.title ?? "بنر"}
                fill
                sizes="(max-width: 768px) 100vw, 1440px"
                className="object-cover opacity-80 transition-transform duration-500 group-hover:scale-[1.02]"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-l from-black/70 via-black/25 to-transparent" />
            <div
              className={`absolute inset-y-0 right-0 flex max-w-[75%] flex-col justify-center gap-1.5 text-white ${
                compact ? "p-4 md:gap-2" : "p-4 md:gap-3 md:p-8"
              }`}
            >
              {banner.title && (
                <p className={compact ? "text-sm font-bold md:text-base" : "text-lg font-bold md:text-2xl"}>
                  {banner.title}
                </p>
              )}
              {banner.description && (
                <p className={`opacity-90 ${compact ? "text-[11px] leading-5 md:text-xs" : "text-xs leading-6 md:text-sm md:leading-7"}`}>
                  {banner.description}
                </p>
              )}
              {banner.button_text && (
                <span className="w-fit rounded-full bg-white/15 px-4 py-1.5 text-[11px] font-bold backdrop-blur transition-colors group-hover:bg-white/25 md:text-xs">
                  {banner.button_text}
                </span>
              )}
            </div>
          </div>
        );

        return href ? (
          <Link key={banner.id} href={href} aria-label={banner.title ?? "بنر"}>
            {card}
          </Link>
        ) : (
          <div key={banner.id}>{card}</div>
        );
      })}
    </div>
  );
}
