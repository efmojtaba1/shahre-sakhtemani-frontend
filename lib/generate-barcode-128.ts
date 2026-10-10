import JsBarcode from "jsbarcode";

/**
 * تولید بارکد خطی Code128 روی یک عنصر SVG.
 * Code128 همهٔ کاراکترها (از جمله خط تیره) را پشتیبانی می‌کند، پس
 * رشتهٔ اسکن‌شده دقیقاً همان مقدار اصلی خواهد بود.
 *
 * @returns SVG سریال‌شده، یا null اگر مقدار خالی/خطا داد.
 */
export interface GenerateBarcode128Options {
  /** ضخامت هر خط عمودی بارکد (پیش‌فرض ۲) */
  width?: number;
  /** ارتفاع بخش خطوط (پیش‌فرض ۴۸) */
  height?: number;
  /** نمایش مقدار متنی زیر بارکد (پیش‌فرض true) */
  displayValue?: boolean;
  /** اندازه فونت مقدار متنی (پیش‌فرض ۱۲) */
  fontSize?: number;
  /** حاشیه دور بارکد (پیش‌فرض ۴) */
  margin?: number;
  /** رنگ خطوط (پیش‌فرض مشکی) */
  lineColor?: string;
  /** رنگ پس‌زمینه (پیش‌فرض سفید) */
  background?: string;
}

export function generateBarcode128Svg(
  value: string,
  options?: GenerateBarcode128Options
): string | null {
  const text = value.trim();
  if (!text) return null;

  try {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    JsBarcode(svg, text, {
      format: "CODE128",
      width: options?.width ?? 2,
      height: options?.height ?? 48,
      displayValue: options?.displayValue ?? true,
      fontSize: options?.fontSize ?? 12,
      margin: options?.margin ?? 4,
      background: options?.background ?? "#ffffff",
      lineColor: options?.lineColor ?? "#000000",
    });
    return svg.outerHTML || null;
  } catch {
    return null;
  }
}

/**
 * تولید بارکد Code128 به‌صورت Data URL (SVG inline).
 *
 * برای جاهایی که نمی‌توان SVG مستقیم قرار داد: خروجی‌های Excel/PDF
 * که از html2canvas رندر می‌شوند و هر جایی که تصویر مستقل لازم است.
 *
 * @returns Data URL تصویر، یا null اگر مقدار خالی/خطا داد.
 */
export function generateBarcode128DataUrl(
  value: string,
  options?: GenerateBarcode128Options
): string | null {
  const svgHtml = generateBarcode128Svg(value, options);
  if (!svgHtml) return null;

  try {
    const svg = new DOMParser().parseFromString(svgHtml, "image/svg+xml")
      .documentElement as unknown as SVGSVGElement;
    const xml = new XMLSerializer().serializeToString(svg);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  } catch {
    return null;
  }
}
