/**
 * Mapping مرکزی پیام‌رسان‌ها: نام، رنگ برند، پس‌زمینه چیپ و لوگو/نماد هر پلتفرم.
 * هر جای اپ که نیاز به نمایش پلتفرم است از همین‌جا بخوانید (بدون تکرار).
 */
export interface PlatformMeta {
  label: string;
  color: string;
  bg: string;
  glyph: string;
  /** لوگوی رسمی موجود در پروژه (public) */
  logo?: string;
}

const KNOWN: Record<string, PlatformMeta> = {
  telegram: { label: "تلگرام", color: "#229ED9", bg: "#E8F6FD", glyph: "T", logo: "/images/messengers/telegram.svg" },
  bale: { label: "بله", color: "#00B894", bg: "#E6F7F2", glyph: "ب", logo: "/images/messengers/bale.svg" },
  soroush: { label: "سروش پلاس", color: "#196FF0", bg: "#EAF1FE", glyph: "س", logo: "/images/messengers/soroush.svg" },
  eitaa: { label: "ایتا", color: "#E37600", bg: "#FDEFE6", glyph: "ا", logo: "/images/messengers/eitaa.svg" },
  instagram: { label: "اینستاگرام", color: "#C13584", bg: "#FBEAF4", glyph: "IG", logo: "/images/messengers/instagram.svg" },
  whatsapp: { label: "واتساپ", color: "#25D366", bg: "#E6F5F1", glyph: "W", logo: "/images/messengers/whatsapp.svg" },
  rubika: { label: "روبیکا", color: "#7C3AED", bg: "#F1EAFF", glyph: "ر", logo: "/images/messengers/rubika.svg" },
};

const SITE: PlatformMeta = { label: "سایت", color: "#6366F1", bg: "#EEF2FF", glyph: "🌐" };

/** متادیتای پلتفرم؛ خالی یعنی کاربر سایت؛ ناشناخته یعنی نماد عمومی با همان شناسه. */
export function platformMeta(platform?: string | null): PlatformMeta {
  if (!platform) return SITE;
  return KNOWN[platform] ?? { label: platform, color: "#4B5563", bg: "#F3F4F6", glyph: platform.slice(0, 2) };
}
