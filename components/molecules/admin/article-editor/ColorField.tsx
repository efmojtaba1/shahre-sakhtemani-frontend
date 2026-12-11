"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

/**
 * پیکر رنگ مشترک ادیتور مقاله: به‌جای دیالوگ بومی `input[type=color]` که هر مرورگر
 * شکل خودش را دارد (فایرفاکس کامل، کروم ساده)، همین پالت در همهٔ مرورگرها باز می‌شود:
 * ناحیهٔ اشباع/روشنایی، نوار هوی، فیلد کد رنگ، رنگ‌های آماده و قطره‌چکان.
 * قطره‌چکان حالت سمپل خودمان است (نه EyeDropper بومی) تا کرسر موس هم قطره‌چکان شود.
 */

/** رنگ‌های آمادهٔ پالت — ردیف اول خنثی/پایه، بعدی رنگ‌های سایت */
const COLOR_PRESETS = [
  "#000000", "#303042", "#6b7280", "#a5a5d2", "#ffffff",
  "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6",
  "#3b82f6", "#8b5cf6", "#ec4899", "#fff3c4", "#fee2e2",
];

const POPOVER_WIDTH = 208;
/** ارتفاع تخمینی پنل برای باز شدن رو به بالا وقتی جا نیست (با سایزهای داخل پنل هماهنگ است) */
const POPOVER_HEIGHT = 250;

type Hsv = { h: number; s: number; v: number };

/** #rgb یا #rrggbb (با یا بدون #) → #rrggbb کوچک؛ نامعتبر → null */
export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "").toLowerCase();
  if (!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/.test(raw)) return null;
  const full = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw;
  return `#${full}`;
}

function hexToHsv(hex: string): Hsv {
  const normalized = normalizeHex(hex) ?? "#000000";
  const r = Number.parseInt(normalized.slice(1, 3), 16) / 255;
  const g = Number.parseInt(normalized.slice(3, 5), 16) / 255;
  const b = Number.parseInt(normalized.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max };
}

function hsvToRgb({ h, s, v }: Hsv): { r: number; g: number; b: number } {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0]
    : h < 120 ? [x, c, 0]
    : h < 180 ? [0, c, x]
    : h < 240 ? [0, x, c]
    : h < 300 ? [x, 0, c]
    : [c, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

function hsvToHex(hsv: Hsv): string {
  const { r, g, b } = hsvToRgb(hsv);
  const toHex = (value: number) => Math.round(value).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** آیکون قطره‌چکان به‌عنوان کرسر موس (هات‌اسپات روی نوک قطره‌چکان: ۲، ۲۲) */
const EYE_DROPPER_SVG = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">',
  '<g stroke="#fff" stroke-width="4">',
  '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/>',
  '<path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
  "</g>",
  '<g stroke="#111" stroke-width="2">',
  '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/>',
  '<path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
  "</g>",
  "</svg>",
].join("");
const EYE_DROPPER_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(EYE_DROPPER_SVG)}") 2 22, crosshair`;

type Rgba = { r: number; g: number; b: number; a: number };

let colorProbe: HTMLCanvasElement | null = null;

/**
 * هر رنگ CSS (rgb، oklab، oklch، نام رنگ و ...) را با canvas به rgba نرمال می‌کند؛
 * مرورگرهای جدید رنگ Tailwind را به شکل oklab برمی‌گردانند و پارس متنی کافی نیست.
 */
function parseCssColor(value: string): Rgba | null {
  if (typeof document === "undefined") return null;
  colorProbe ??= Object.assign(document.createElement("canvas"), { width: 1, height: 1 });
  const ctx = colorProbe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const sentinel = "#010203";
  ctx.fillStyle = sentinel;
  ctx.fillStyle = value;
  if (ctx.fillStyle === sentinel) return null; // رنگ نامعتبر
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return { r, g, b, a: a / 255 };
}

function rgbaToHex({ r, g, b }: Rgba): string {
  const channel = (value: number) => Math.round(value).toString(16).padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`;
}

const TRIGGER_CLASS =
  "relative flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-gray-200 hover:text-orange-500 disabled:hover:bg-transparent disabled:hover:text-zinc-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300 dark:disabled:hover:text-gray-300";

export function ColorField({
  value,
  onChange,
  title,
  disabled = false,
  sample = "background",
  children,
}: {
  value: string;
  onChange: (hex: string) => void;
  title: string;
  disabled?: boolean;
  /** قطره‌چکان چه چیزی را بردارد: پس‌زمینهٔ عنصر زیر موس یا رنگ متنش */
  sample?: "background" | "text";
  /** آیکون دکمهٔ بازکنندهٔ پالت */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const pickingRef = useRef(false);
  const stopPickingRef = useRef<(() => void) | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(value));
  const [hexDraft, setHexDraft] = useState(value);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const svRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const triangleRef = useRef<HTMLCanvasElement>(null);

  const close = useCallback(() => {
    stopPickingRef.current?.();
    setOpen(false);
    setPos(null);
  }, []);

  const toggle = () => {
    if (disabled) return;
    if (open) {
      close();
      return;
    }
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 8;
    const gap = 4;
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const openUp = spaceBelow < POPOVER_HEIGHT && rect.top > spaceBelow;
    const top = openUp ? rect.top - gap - POPOVER_HEIGHT : rect.bottom + gap;
    const left = Math.min(Math.max(margin, rect.left), window.innerWidth - POPOVER_WIDTH - margin);
    setHsv(hexToHsv(value));
    setHexDraft(normalizeHex(value) ?? value);
    setPos({
      top: Math.max(margin, Math.min(top, window.innerHeight - POPOVER_HEIGHT - margin)),
      left,
    });
    setOpen(true);
  };

  // مثل پنل ایموجی: با کلیک بیرون، Escape، اسکرول یا تغییر اندازه بسته می‌شود
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      // کلیک سمپل قطره‌چکان نباید پنل را ببندد
      if (pickingRef.current) return;
      const target = event.target as Node;
      if (popoverRef.current?.contains(target) || anchorRef.current?.contains(target)) return;
      close();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const handleScroll = (event: Event) => {
      const target = event.target;
      if (popoverRef.current && target instanceof Node && popoverRef.current.contains(target)) return;
      close();
    };
    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open, close]);

  // اگر کامپوننت در حال سمپل از صفحه برود کرسر و لیسنرها پاک شوند
  useEffect(() => () => stopPickingRef.current?.(), []);

  /** هر تغییر همان لحظه اعمال می‌شود (مثل پیکر بومی مرورگر) */
  const apply = (next: Hsv) => {
    setHsv(next);
    const hex = hsvToHex(next);
    setHexDraft(hex);
    onChange(hex);
  };

  const updateFromSv = (clientX: number, clientY: number) => {
    const element = svRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const v = 1 - Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    apply({ ...hsv, s, v });
  };

  const updateFromHue = (clientX: number) => {
    const element = hueRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const h = Math.min(359.9, Math.max(0, ((clientX - rect.left) / rect.width) * 360));
    apply({ ...hsv, h });
  };

  /**
   * مثلث اشباع/روشنایی (مثل GIMP): راس بالا سفید، پایین‌چپ سیاه، پایین‌راست رنگ خالص.
   * هر نقطهٔ داخل مثلث با مختصات باری‌سنتریک به (s, v) تبدیل می‌شود.
   */
  const updateFromTriangle = (clientX: number, clientY: number) => {
    const element = triangleRef.current;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const px = (clientX - rect.left) / rect.width;
    const py = (clientY - rect.top) / rect.height;
    // وزن‌های سفید/سیاه/رنگ خالص (بیرون مثلث به نزدیک‌ترین لبه clamp می‌شود)
    const raw = [1 - py, 0.5 + 0.5 * py - px, px + 0.5 * py - 0.5].map((weight) => Math.max(0, weight));
    const sum = raw[0] + raw[1] + raw[2];
    if (sum === 0) return;
    const [, blackWeight, hueWeight] = raw.map((weight) => weight / sum);
    const v = 1 - blackWeight;
    const s = v > 0 ? hueWeight / v : 0;
    apply({ h: hsv.h, s, v });
  };

  /** موقعیت نشانگر روی مثلث از روی (s, v) */
  const triangleMarker = {
    x: 0.5 * hsv.v * (1 - hsv.s) + hsv.s * hsv.v,
    y: 1 - hsv.v + hsv.s * hsv.v,
  };

  // نقاشی مثلث با درون‌یابی خطی بین سه راس (فقط وقتی پنل باز است)
  useEffect(() => {
    const canvas = triangleRef.current;
    if (!open || !canvas) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const context = canvas.getContext("2d");
    if (!context) return;
    const image = context.createImageData(canvas.width, canvas.height);
    const hue = hsvToRgb({ h: hsv.h, s: 1, v: 1 });
    for (let y = 0; y < canvas.height; y += 1) {
      const py = (y + 0.5) / canvas.height;
      for (let x = 0; x < canvas.width; x += 1) {
        const px = (x + 0.5) / canvas.width;
        const whiteWeight = 1 - py;
        const blackWeight = 0.5 + 0.5 * py - px;
        const hueWeight = px + 0.5 * py - 0.5;
        if (whiteWeight < 0 || blackWeight < 0 || hueWeight < 0) continue;
        const offset = (y * canvas.width + x) * 4;
        image.data[offset] = whiteWeight * 255 + hueWeight * hue.r;
        image.data[offset + 1] = whiteWeight * 255 + hueWeight * hue.g;
        image.data[offset + 2] = whiteWeight * 255 + hueWeight * hue.b;
        image.data[offset + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }, [open, hsv.h]);

  /** رنگ زیر نقطهٔ کلیک: لایه‌های پس‌زمینه روی هم چیده می‌شوند یا رنگ متن برداشته می‌شود */
  const sampleAt = (clientX: number, clientY: number): string | null => {
    const target = document.elementFromPoint(clientX, clientY);
    if (!target) return null;
    if (sample === "text") {
      const textColor = parseCssColor(getComputedStyle(target).color);
      return textColor ? rgbaToHex(textColor) : null;
    }
    const layers: Rgba[] = [];
    for (let node: Element | null = target; node; node = node.parentElement) {
      const layer = parseCssColor(getComputedStyle(node).backgroundColor);
      if (!layer || layer.a === 0) continue;
      layers.push(layer);
      if (layer.a >= 1) break;
    }
    if (layers.length === 0) {
      const textColor = parseCssColor(getComputedStyle(target).color);
      return textColor ? rgbaToHex(textColor) : null;
    }
    // از پایین‌ترین لایه به بالا ترکیب (source-over) تا رنگ دیده‌شده به دست آید
    let composed = { r: 255, g: 255, b: 255 };
    for (let index = layers.length - 1; index >= 0; index -= 1) {
      const layer = layers[index];
      composed = {
        r: layer.r * layer.a + composed.r * (1 - layer.a),
        g: layer.g * layer.a + composed.g * (1 - layer.a),
        b: layer.b * layer.a + composed.b * (1 - layer.a),
      };
    }
    return rgbaToHex({ ...composed, a: 1 });
  };

  /** حالت سمپل: کرسر کل صفحه قطره‌چکان می‌شود؛ کلیک بعدی رنگ را برمی‌دارد و Escape لغو می‌کند */
  const startPicking = () => {
    if (pickingRef.current || disabled) return;
    pickingRef.current = true;
    setPicking(true);
    const cursorStyle = document.createElement("style");
    cursorStyle.textContent = `*, *::before, *::after { cursor: ${EYE_DROPPER_CURSOR} !important; }`;
    document.head.appendChild(cursorStyle);

    let clickSuppressor: ((event: MouseEvent) => void) | null = null;
    let suppressorTimer: number | null = null;

    const stop = () => {
      pickingRef.current = false;
      setPicking(false);
      cursorStyle.remove();
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown, true);
      if (suppressorTimer !== null) window.clearTimeout(suppressorTimer);
      if (clickSuppressor) window.removeEventListener("click", clickSuppressor, true);
      clickSuppressor = null;
      suppressorTimer = null;
      stopPickingRef.current = null;
    };

    // کلیک سمپل نباید روی دکمه/لینک زیرش هم اجرا شود
    const suppressNextClick = () => {
      clickSuppressor = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
      };
      window.addEventListener("click", clickSuppressor, true);
      suppressorTimer = window.setTimeout(() => {
        if (clickSuppressor) window.removeEventListener("click", clickSuppressor, true);
        clickSuppressor = null;
      }, 400);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (popoverRef.current?.contains(event.target as Node)) {
        stop();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const hex = sampleAt(event.clientX, event.clientY);
      stop();
      suppressNextClick();
      if (hex) apply(hexToHsv(hex));
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      stop();
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown, true);
    stopPickingRef.current = stop;
  };

  return (
    <>
      <button
        ref={anchorRef}
        type="button"
        title={title}
        aria-label={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        // کلیک نباید فوکوس و انتخاب ادیتور را بدزدد
        onMouseDown={(event) => event.preventDefault()}
        onClick={toggle}
        className={`${TRIGGER_CLASS} ${disabled ? "opacity-40" : "cursor-pointer"}`}
      >
        {children}
      </button>
      {open && pos && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={title}
          className="fixed z-50 flex select-none flex-col gap-2 rounded-xl border border-gray-200 bg-white p-2.5 shadow-lg dark:border-white/10 dark:bg-zinc-800"
          style={{ top: pos.top, left: pos.left, width: POPOVER_WIDTH }}
        >
          <div className="flex gap-2">
            {/* مثلث اشباع/روشنایی (مثل GIMP) سمت راست پالت */}
            <div className="relative h-28 w-16 shrink-0">
              <canvas
                ref={triangleRef}
                aria-label="مثلث اشباع و روشنایی"
                role="presentation"
                className="h-full w-full cursor-crosshair touch-none rounded-md border border-gray-200 dark:border-white/10"
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                  updateFromTriangle(event.clientX, event.clientY);
                }}
                onPointerMove={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  updateFromTriangle(event.clientX, event.clientY);
                }}
              />
              <span
                className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
                style={{
                  left: `${triangleMarker.x * 100}%`,
                  top: `${triangleMarker.y * 100}%`,
                  backgroundColor: hsvToHex(hsv),
                }}
              />
            </div>
          <div
            ref={svRef}
            aria-label="اشباع و روشنایی رنگ"
            role="presentation"
            className="relative h-28 flex-1 cursor-crosshair touch-none overflow-hidden rounded-md border border-gray-200 dark:border-white/10"
            style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              updateFromSv(event.clientX, event.clientY);
            }}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              updateFromSv(event.clientX, event.clientY);
            }}
          >
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white to-transparent" />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black to-transparent" />
            <span
              className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: hsvToHex(hsv),
              }}
            />
          </div>
          </div>

          <div
            ref={hueRef}
            aria-label="درجهٔ رنگ (هوی)"
            role="presentation"
            className="relative h-3 w-full cursor-pointer touch-none rounded-full"
            style={{
              background:
                "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)",
            }}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              updateFromHue(event.clientX);
            }}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              updateFromHue(event.clientX);
            }}
          >
            <span
              className="pointer-events-none absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
              style={{ left: `${(hsv.h / 360) * 100}%` }}
            />
          </div>
          <div className="flex items-center gap-1">
            <input
              type="text"
              dir="ltr"
              aria-label="کد رنگ"
              placeholder="#rrggbb"
              value={hexDraft}
              onChange={(event) => {
                const next = event.target.value;
                setHexDraft(next);
                const normalized = normalizeHex(next);
                if (!normalized) return;
                setHsv(hexToHsv(normalized));
                onChange(normalized);
              }}
              onBlur={() => setHexDraft(hsvToHex(hsv))}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              className="h-6 min-w-0 flex-1 rounded border border-gray-200 bg-transparent px-1.5 text-center font-mono text-[11px] font-semibold text-zinc-600 dark:border-white/10 dark:text-gray-300"
            />
            <button
              type="button"
              title="برداشتن رنگ از صفحه"
              aria-label="برداشتن رنگ از صفحه"
              aria-pressed={picking}
              className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-500 hover:bg-gray-200 hover:text-orange-500 dark:text-gray-300 dark:hover:bg-white/10 dark:hover:text-orange-300 ${picking ? "bg-orange-100 text-orange-500 dark:bg-white/10 dark:text-orange-300" : ""}`}
              onClick={startPicking}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m2 22 1-1h3l9-9" />
                <path d="M3 21v-3l9-9" />
                <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
              </svg>
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                title={preset}
                aria-label={`رنگ ${preset}`}
                className="h-4 w-full cursor-pointer rounded border border-black/10 dark:border-white/20"
                style={{ backgroundColor: preset }}
                onClick={() => apply(hexToHsv(preset))}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
