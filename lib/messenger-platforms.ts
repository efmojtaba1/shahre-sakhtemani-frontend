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
  /** مسیر SVG با viewBox 0 0 24 24 */
  path?: string;
}

const WHATSAPP_PATH =
  "M12 2a10 10 0 00-8.6 15.1L2 22l5.1-1.3A10 10 0 1012 2zm5 13.9c-.2.6-1.2 1.1-1.7 1.2-.4 0-1 .1-1.6-.1a13 13 0 01-5.7-5c-.4-.7-.9-1.6-.9-2.5 0-.9.5-1.3.6-1.5.2-.2.4-.3.6-.3h.5c.1 0 .3-.1.5.4l.7 1.7c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.2.5.1.7-.1l1-1.1c.2-.3.4-.2.7-.1l1.6.8c.3.1.5.2.5.4 0 .1 0 .7-.3 1.3z";

const KNOWN: Record<string, PlatformMeta> = {
  telegram: { label: "تلگرام", color: "#229ED9", bg: "#E8F6FD", glyph: "T", logo: "/images/footer/telegram.png" },
  bale: { label: "بله", color: "#0F9D58", bg: "#E7F6EE", glyph: "ب" },
  soroush: { label: "سروش پلاس", color: "#E4002B", bg: "#FDE8EB", glyph: "س" },
  eitaa: { label: "ایتا", color: "#EF6C1F", bg: "#FDEFE6", glyph: "ا" },
  instagram: { label: "اینستاگرام", color: "#C13584", bg: "#FBEAF4", glyph: "IG", logo: "/images/footer/instagram-logo-3.png" },
  whatsapp: { label: "واتساپ", color: "#25D366", bg: "#E6F5F1", glyph: "W", path: WHATSAPP_PATH },
  rubika: { label: "روبیکا", color: "#7C3AED", bg: "#F1EAFF", glyph: "ر" },
};

const SITE: PlatformMeta = { label: "سایت", color: "#6366F1", bg: "#EEF2FF", glyph: "🌐" };

/** متادیتای پلتفرم؛ خالی یعنی کاربر سایت؛ ناشناخته یعنی نماد عمومی با همان شناسه. */
export function platformMeta(platform?: string | null): PlatformMeta {
  if (!platform) return SITE;
  return KNOWN[platform] ?? { label: platform, color: "#4B5563", bg: "#F3F4F6", glyph: platform.slice(0, 2) };
}
