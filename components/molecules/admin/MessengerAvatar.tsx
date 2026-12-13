import Image from "next/image";
import { platformMeta } from "@/lib/messenger-platforms";

const AVATAR_COLORS = ["#F59E0B", "#10B981", "#3B82F6", "#8B5CF6", "#EC4899", "#14B8A6", "#F97316", "#6366F1"];

function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  // بخش‌های عددی/نمادی (مثل «#3» در «کاربر #3») حرف اول به حساب نمی‌آیند
  const words = parts.filter((part) => /\p{L}/u.test(part));
  const source = words.length > 0 ? words : parts;
  // حرف اول دو کلمهٔ اول؛ اگر نام یک کلمه بود، دو حرف اول همان کلمه
  const twoWords = source.slice(0, 2).map((part) => Array.from(part)[0] ?? "").join("");
  const letters = twoWords.length >= 2 ? twoWords : Array.from(source[0] ?? "").slice(0, 2).join("");
  // فاصلهٔ نشکن تا در آواتار کوچک نشکند (Array.from برای ایموجی/سوروگیت)
  return Array.from(letters).join("\u00A0");
}

interface MessengerAvatarProps {
  name: string;
  /** شناسه پیام‌رسان؛ null یعنی کاربر سایت (بدون نشان) */
  platform?: string | null;
  size?: number;
  /** حروف را کمی بالاتر ببر تا نشان پیام‌رسان رویشان نیفتد (چت زنده) */
  liftInitial?: boolean;
}

/**
 * آواتار گرد مشتری با نشان کوچک پیام‌رسان روی لبه پایین.
 * مکان نشان با ویژگی‌های منطقی (inline-end) است تا در RTL/LTR خودکار آینه شود.
 */
export function MessengerAvatar({ name, platform, size = 36, liftInitial = false }: MessengerAvatarProps) {
  const meta = platform ? platformMeta(platform) : null;
  const badge = Math.max(14, Math.round(size * 0.42));

  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <span
        aria-hidden
        className="badge-center flex h-full w-full items-center justify-center rounded-full font-bold leading-none text-white"
        style={{
          backgroundColor: avatarColor(name || "?"),
          fontSize: Math.round(size * 0.34),
        }}
      >
        {/* جابه‌جایی فقط روی حروف است، نه کل دایرهٔ آواتار؛ تا نشان پیام‌رسان رویشان نیفتد */}
        <span
          style={{
            display: "inline-block",
            transform: liftInitial
              ? "translateY(-0.28em)"
              : meta
                ? "translateY(-0.08em)"
                : undefined,
          }}
        >
          {initials(name)}
        </span>
      </span>
      {meta && (
        <span
          title={meta.label}
          aria-label={meta.label}
          className="absolute inline-flex items-center justify-center rounded-full ring-2 ring-white dark:ring-zinc-900"
          style={{
            width: badge,
            height: badge,
            backgroundColor: meta.logo ? "#fff" : meta.color,
            insetInlineEnd: -Math.round(badge * 0.12),
            insetBlockEnd: -Math.round(badge * 0.12),
          }}
        >
          {meta.logo ? (
            <Image src={meta.logo} alt={meta.label} width={badge} height={badge} unoptimized className="h-full w-full object-contain" />
          ) : (
            <span aria-hidden className="font-bold text-white" style={{ fontSize: Math.round(badge * 0.5), lineHeight: 1 }}>
              {meta.glyph}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
