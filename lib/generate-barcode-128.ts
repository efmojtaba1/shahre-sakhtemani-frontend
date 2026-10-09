import JsBarcode from "jsbarcode";

/**
 * تولید بارکد خطی Code128 روی یک عنصر SVG.
 * Code128 همهٔ کاراکترها (از جمله خط تیره) را پشتیبانی می‌کند، پس
 * رشتهٔ اسکن‌شده دقیقاً همان مقدار اصلی خواهد بود.
 *
 * @returns SVG سریال‌شده، یا null اگر مقدار خالی/خطا داد.
 */
export function generateBarcode128Svg(value: string): string | null {
  const text = value.trim();
  if (!text) return null;

  try {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    JsBarcode(svg, text, {
      format: "CODE128",
      width: 2,
      height: 48,
      displayValue: true,
      fontSize: 12,
      margin: 4,
      background: "#ffffff",
      lineColor: "#000000",
    });
    return svg.outerHTML || null;
  } catch {
    return null;
  }
}
