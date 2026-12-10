import { type EditorView } from "@tiptap/pm/view";

/** ناحیهٔ گوشهٔ قاب (px) که وقتی موس داخلش می‌رود نشانگر دو جهته می‌شود */
const RESIZE_CORNER_ZONE = 16;

/**
 * اگر موس نزدیک یکی از چهار گوشهٔ قاب باشد، جهت کشیدن (چپ/راست) و نشانگر مورب همان گوشه
 * را برمی‌گرداند: بالا-چپ و پایین-راست ۱۳۵ درجه (nwse)، بالا-راست و پایین-چپ ۴۵ درجه (nesw).
 */
function resizeCornerAt(
  frame: HTMLElement,
  event: MouseEvent
): { side: "left" | "right"; cursor: string } | null {
  const rect = frame.getBoundingClientRect();
  const nearX =
    event.clientX - rect.left <= RESIZE_CORNER_ZONE
      ? "left"
      : rect.right - event.clientX <= RESIZE_CORNER_ZONE
        ? "right"
        : null;
  if (!nearX) return null;
  const nearTop = event.clientY - rect.top <= RESIZE_CORNER_ZONE;
  const nearBottom = rect.bottom - event.clientY <= RESIZE_CORNER_ZONE;
  if (!nearTop && !nearBottom) return null;
  const diagonal = (nearX === "left") === nearTop ? "nwse-resize" : "nesw-resize";
  return { side: nearX, cursor: diagonal };
}

/**
 * تغییر عرض با کشیدن از گوشه‌های خود قاب (بدون مربع دسته روی تصویر):
 * نزدیک هر گوشه نشانگر مورب همان گوشه و از هر گوشه مثل ورد/فتوشاپ قابل کشیدن است.
 */
export function attachCornerResize(
  frame: HTMLElement,
  editor: { view: EditorView },
  getPos: () => number | undefined,
  getAttrs: () => Record<string, unknown>
) {
  let dragging = false;

  frame.addEventListener("pointermove", (event) => {
    if (dragging) return;
    frame.style.cursor = resizeCornerAt(frame, event)?.cursor ?? "";
  });

  frame.addEventListener("pointerleave", () => {
    if (dragging) return;
    frame.style.cursor = "";
  });

  frame.addEventListener("pointerdown", (event) => {
    const corner = resizeCornerAt(frame, event);
    if (!corner) return;
    const side = corner.side;
    event.preventDefault();
    event.stopPropagation();
    dragging = true;
    frame.style.cursor = corner.cursor;
    frame.setPointerCapture(event.pointerId);
    const container = editor.view.dom;
    const containerStyle = getComputedStyle(container);
    const containerWidth =
      container.clientWidth -
      Number.parseFloat(containerStyle.paddingLeft) -
      Number.parseFloat(containerStyle.paddingRight);
    const startWidth = frame.getBoundingClientRect().width;
    const startX = event.clientX;
    let percent = Math.round((startWidth / containerWidth) * 100);
    const onMove = (moveEvent: PointerEvent) => {
      /** سمت فیزیکی گوشه تعیین می‌کند کشیدن به کدام جهت عرض را زیاد کند */
      const delta = side === "left" ? startX - moveEvent.clientX : moveEvent.clientX - startX;
      percent = Math.min(100, Math.max(10, Math.round(((startWidth + delta) / containerWidth) * 100)));
      frame.style.width = `${percent}%`;
    };
    const onUp = () => {
      dragging = false;
      frame.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const pos = getPos();
      if (typeof pos === "number") {
        const tr = editor.view.state.tr.setNodeMarkup(pos, undefined, {
          ...getAttrs(),
          width: `${percent}%`,
        });
        editor.view.dispatch(tr);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
}
