/**
 * اسپرایت آیکون‌های SVG
 */
import { svgSpriteHtml } from "./svg-sprite.content";

export function SvgSprite() {
  return <div className="hidden" aria-hidden dangerouslySetInnerHTML={{ __html: svgSpriteHtml }} />;
}
