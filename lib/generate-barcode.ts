import JsBarcode from "jsbarcode";

/**
 * تولید بارکد خطی برای محصولات و سفارشات.
 *
 * محصول → EAN-13 (استاندارد جهانی GS1):
 *   فقط عدد ۱۳ رقمی، عرض فیزیکی ثابت (۹۵ واحد ≈ نصف Code128).
 *   مثال: 6260000000017
 *
 * سفارش/کد داخلی → Code128:
 *   کاراکترهای دلخواه (حروف، خط تیره)، برای کدهایی که ۱۳ رقم نیستند.
 *
 * انتخاب خودکار بر اساس مقدار انجام می‌شود.
 */

export interface BarcodeOptions {
  width?: number;
  height?: number;
  fontSize?: number;
  margin?: number;
  displayValue?: boolean;
}

/** آیا مقدار یک EAN-13 معتبر است (۱۳ رقم)؟ */
export function isEan13(value: string): boolean {
  return /^[0-9]{13}$/.test(value.trim());
}

function detectFormat(text: string): "EAN13" | "CODE128" {
  return isEan13(text) ? "EAN13" : "CODE128";
}

/**
 * تولید بارکد به‌صورت SVG سریال‌شده.
 * @returns SVG یا null اگر مقدار نامعتبر بود.
 */
export function generateBarcodeSvg(
  value: string,
  options?: BarcodeOptions
): string | null {
  const text = value.trim();
  if (!text) return null;

  const format = detectFormat(text);

  try {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    JsBarcode(svg, text, {
      format,
      width: options?.width ?? (format === "EAN13" ? 2 : 1.5),
      height: options?.height ?? 48,
      displayValue: options?.displayValue ?? true,
      fontSize: options?.fontSize ?? 12,
      margin: options?.margin ?? 4,
      background: "#ffffff",
      lineColor: "#000000",
    });
    return svg.outerHTML || null;
  } catch {
    return null;
  }
}

/**
 * تولید بارکد به‌صورت data URL (PNG) — برای تگ <img>.
 * @returns data URL یا null اگر مقدار نامعتبر بود.
 */
export function generateBarcodeDataUrl(
  value: string,
  options?: BarcodeOptions
): string | null {
  const text = value.trim();
  if (!text) return null;

  const format = detectFormat(text);

  try {
    const canvas = document.createElement("canvas");
    JsBarcode(canvas, text, {
      format,
      width: options?.width ?? (format === "EAN13" ? 2 : 1.5),
      height: options?.height ?? 48,
      displayValue: options?.displayValue ?? true,
      fontSize: options?.fontSize ?? 12,
      margin: options?.margin ?? 4,
      background: "#ffffff",
      lineColor: "#000000",
    });
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}
