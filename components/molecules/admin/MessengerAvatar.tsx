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
  if (parts.length === 1) return parts[0].slice(0, 2);
  return (parts[0][0] ?? "") + (parts[1][0] ?? "");
}

interface MessengerAvatarProps {
  name: string;
  /** شناسه پیام‌رسان؛ null یعنی کاربر سایت (بدون نشان) */
  platform?: string | null;
  size?: number;
}

/**
 * آواتار گرد مشتری با نشان کوچک پیام‌رسان روی لبه پایین.
 * مکان نشان با ویژگی‌های منطقی (inline-end) است تا در RTL/LTR خودکار آینه شود.
 */
export function MessengerAvatar({ name, platform, size = 36 }: MessengerAvatarProps) {
  const meta = platform ? platformMeta(platform) : null;
  const badge = Math.max(12, Math.round(size * 0.38));
  const inner = Math.round(badge * 0.62);

  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <span
        aria-hidden
        className="badge-center h-full w-full rounded-full font-bold text-white"
        style={{ backgroundColor: avatarColor(name || "?"), fontSize: Math.round(size * 0.34) }}
      >
        {initials(name)}
      </span>
      {meta && (
        <span
          title={meta.label}
          aria-label={meta.label}
          className="absolute inline-flex items-center justify-center rounded-full ring-2 ring-white dark:ring-zinc-900"
          style={{
            width: badge,
            height: badge,
            backgroundColor: meta.color,
            insetInlineEnd: -Math.round(badge * 0.12),
            insetBlockEnd: -Math.round(badge * 0.12),
          }}
        >
          {meta.logo ? (
            <Image src={meta.logo} alt={meta.label} width={inner} height={inner} className="object-contain" />
          ) : meta.path ? (
            <svg viewBox="0 0 24 24" width={inner} height={inner} fill="#fff" aria-hidden>
              <path d={meta.path} />
            </svg>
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
