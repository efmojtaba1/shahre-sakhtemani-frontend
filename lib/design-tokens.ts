/**
 * CITY Design Tokens v2 — TypeScript mirror of globals.css @theme
 * Phase 1: Foundations (single source for JS-side access)
 *
 * قوانین:
 * - رنگ‌ها فقط از همین لیست؛ رنگ inline ممنوع
 * - radius فقط: control(8) / card(12) / container(16) / full(چیپ)
 * - spacing مضرب 4
 * - اعداد همیشه با formatPrice و کلاس .num
 */

export const tokens = {
  color: {
    primary: "#22247C",
    primaryDark: "#1A1C5E",
    brand: "#5A57D6",
    brandDark: "#4946C2",
    accent: "#FFBD5C",
    accentDark: "#F5A623",
    surface: "#FFFFFF",
    surfaceMuted: "#F8F8FB",
    field: "#EBEDF9",
    borderSubtle: "#D3D3F5",
    ink: "#303042",
    inkSecondary: "#5A5A76",
    inkMuted: "#70708F",
    inkFaint: "#BDBDBD",
    success: "#2F9A62",
    danger: "#E14C6B",
  },

  radius: { control: 8, card: 12, container: 16 },

  /** مقیاس فونت (px) — بدون مقدار خارج از این لیست */
  font: {
    display: { h1: 42, h2: 28, h3: 24 },
    body: { xl: 24, lg: 18, md: 16, sm: 14, xs: 12 },
  },

  /** مدت‌های مجاز انیمیشن (ms) */
  motion: { fast: 150, base: 300 },
} as const;

/** Layout constants — از فیگما */
export const layout = {
  canvas: 1440,
  content: 1280,
  headerHeight: { mobile: 64, desktop: 96 },
  filterSidebar: 282,
  cartDrawer: 431,
} as const;

/** فرمت قیمت فارسی/لاتین — همیشه از این استفاده شود */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

/**
 * جداکنندهٔ سه‌رقمی برای فیلدهای ورودی خام (`<input>` بدون MoneyInput).
 * فقط ارقام را نگه می‌دارد و با کاما جدا می‌کند؛ برای onChange استفاده شود.
 *
 * @example
 * value={priceText}
 * onChange={(e) => setPriceText(formatPriceInput(e.target.value))}
 */
export function formatPriceInput(input: string): string {
  const digits = input.replace(/[^\d]/g, "");
  if (!digits) return "";
  return new Intl.NumberFormat("en-US").format(Number(digits));
}

/** پارس کردن مقدار فرمت‌شده (با کاما) به عدد — برای ارسال به API */
export function parsePriceInput(input: string): number {
  const digits = String(input ?? "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

/** تاریخ شمسی — با verta سمت بک‌اند هماهنگ */
export function formatJalali(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("fa-IR-u-nu-latn", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}
