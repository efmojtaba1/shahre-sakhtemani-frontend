"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

/**
 * پرت از کامپوننت کافه‌شاپ (ShopPriceRangeFilter) — اسلایدر دوتاییِ نرم با pointer capture.
 * بستر LTR: کمترین=چپ، بیشترین=راست؛ برچسب اعداد زیر دستگیره‌ها حرکت می‌کنند.
 */

const THUMB_SIZE_PX = 18;

function snapToStep(raw: number, boundsMin: number, boundsMax: number, step: number): number {
  const snapped = Math.round((raw - boundsMin) / step) * step + boundsMin;
  return Math.min(boundsMax, Math.max(boundsMin, snapped));
}

function valueToCenterPx(value: number, trackWidth: number, boundsMin: number, boundsMax: number): number {
  if (trackWidth <= 0) return THUMB_SIZE_PX / 2;
  const span = Math.max(boundsMax - boundsMin, 1);
  const ratio = Math.min(1, Math.max(0, (value - boundsMin) / span));
  const travel = trackWidth - THUMB_SIZE_PX;
  return THUMB_SIZE_PX / 2 + ratio * travel;
}

function centerPxToValue(px: number, trackWidth: number, boundsMin: number, boundsMax: number, step: number): number {
  if (trackWidth <= 0) return boundsMin;
  const travel = trackWidth - THUMB_SIZE_PX;
  const ratio = Math.min(1, Math.max(0, (px - THUMB_SIZE_PX / 2) / travel));
  const raw = boundsMin + ratio * (boundsMax - boundsMin);
  return snapToStep(raw, boundsMin, boundsMax, step);
}

function centerStyle(px: number): CSSProperties {
  return { left: px, transform: "translateX(-50%)" };
}

const thumbLabelClass = "pointer-events-none absolute z-10 whitespace-nowrap";
const thumbClass =
  "shop-price-range-thumb absolute top-1/2 z-30 m-0 shrink-0 appearance-none border-0 p-0 -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab active:cursor-grabbing";

export function PriceRangeSlider({
  min,
  max,
  valueMin,
  valueMax,
  cheapestLabel,
  expensiveLabel,
  onChange,
}: {
  min: number;
  max: number;
  valueMin: number;
  valueMax: number;
  cheapestLabel: string;
  expensiveLabel: string;
  onChange: (min: number, max: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const valueMinRef = useRef(valueMin);
  const valueMaxRef = useRef(valueMax);
  const [trackWidth, setTrackWidth] = useState(0);
  const [activeHandle, setActiveHandle] = useState<"min" | "max" | null>(null);

  useEffect(() => {
    valueMinRef.current = valueMin;
    valueMaxRef.current = valueMax;
  }, [valueMin, valueMax]);

  const measureTrack = useCallback(() => {
    const w = trackRef.current?.getBoundingClientRect().width ?? 0;
    setTrackWidth(w);
  }, []);

  useLayoutEffect(() => {
    measureTrack();
    const el = trackRef.current;
    if (!el) return;
    const ro = new ResizeObserver(measureTrack);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureTrack]);

  const span = Math.max(max - min, 1);
  const step = Math.max(1, Math.round(span / 100));

  const minCenterPx = valueToCenterPx(valueMin, trackWidth, min, max);
  const maxCenterPx = valueToCenterPx(valueMax, trackWidth, min, max);
  const cheapestLabelPx = valueToCenterPx(min, trackWidth, min, max);
  const expensiveLabelPx = valueToCenterPx(max, trackWidth, min, max);
  const fillLeft = minCenterPx;
  const fillWidth = Math.max(0, maxCenterPx - minCenterPx);

  const fmt = (n: number) => n.toLocaleString("en");

  /** همهٔ ورودی‌ها در ref — درگ هرگز به closure قدیمی (bounds اولیه/null) قفل نمی‌شود */
  const latest = useRef({ min, max, step, onChange });
  useEffect(() => {
    latest.current = { min, max, step, onChange };
  }, [min, max, step, onChange]);

  const updateFromPointer = useCallback((handle: "min" | "max", clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const { min, max, step, onChange } = latest.current;
    const rect = track.getBoundingClientRect();
    const px = clientX - rect.left;
    const next = centerPxToValue(px, rect.width, min, max, step);
    if (handle === "min") {
      const capped = Math.min(next, valueMaxRef.current - step);
      if (capped !== valueMinRef.current) onChange(capped, valueMaxRef.current);
    } else {
      const capped = Math.max(next, valueMinRef.current + step);
      if (capped !== valueMaxRef.current) onChange(valueMinRef.current, capped);
    }
  }, []);

  const startDrag = useCallback(
    (handle: "min" | "max", event: ReactPointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      setActiveHandle(handle);
      updateFromPointer(handle, event.clientX);

      const onMove = (ev: PointerEvent) => {
        updateFromPointer(handle, ev.clientX);
      };
      const onEnd = () => {
        setActiveHandle(null);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    },
    [updateFromPointer],
  );

  return (
    <div dir="ltr" className="relative w-full overflow-visible pt-5 pb-6">
      <span dir="rtl" className={`${thumbLabelClass} top-0 text-[10px] text-ink-muted`} style={centerStyle(cheapestLabelPx)}>
        {cheapestLabel}
      </span>
      <span dir="rtl" className={`${thumbLabelClass} top-0 text-[10px] text-ink-muted`} style={centerStyle(expensiveLabelPx)}>
        {expensiveLabel}
      </span>

      <div ref={trackRef} className="relative w-full overflow-visible" style={{ height: THUMB_SIZE_PX }}>
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-[1] h-1.5 -translate-y-1/2 rounded-full bg-field" aria-hidden />
        <div
          className="pointer-events-none absolute top-1/2 z-[2] h-1.5 -translate-y-1/2 rounded-full bg-brand"
          style={{ left: fillLeft, width: fillWidth }}
          aria-hidden
        />

        <button
          type="button"
          role="slider"
          aria-label={cheapestLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={valueMin}
          className={`${thumbClass} ${activeHandle === "max" ? "z-20" : "z-40"}`}
          style={{ left: minCenterPx }}
          onPointerDown={(e) => startDrag("min", e)}
        />
        <button
          type="button"
          role="slider"
          aria-label={expensiveLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={valueMax}
          className={`${thumbClass} ${activeHandle === "min" ? "z-20" : "z-40"}`}
          style={{ left: maxCenterPx }}
          onPointerDown={(e) => startDrag("max", e)}
        />
      </div>

      <span dir="ltr" className={`${thumbLabelClass} bottom-0 num text-[11px] font-bold text-brand`} style={centerStyle(minCenterPx)}>
        {fmt(valueMin)}
      </span>
      <span dir="ltr" className={`${thumbLabelClass} bottom-0 num text-[11px] font-bold text-brand`} style={centerStyle(maxCenterPx)}>
        {fmt(valueMax)}
      </span>
    </div>
  );
}
