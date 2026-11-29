"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type ChangeEvent,
  type ChangeEventHandler,
  type FocusEvent,
  type FocusEventHandler,
  type RefObject,
} from "react";

export const RTL_FIELD_CLASS = "rtl-field";
export const LTR_FIELD_CLASS = "ltr-field text-left placeholder:text-left";

export type FieldDir = "rtl" | "ltr";
type Dir = FieldDir;

export function resolveFieldDir(
  localeDir: Dir,
  explicitDir?: Dir
): Dir {
  return explicitDir ?? localeDir;
}

/** مرورگر پس از تایپ ممکن است dir را به ltr بگذارد؛ با خالی شدن فیلد RTL را برمی‌گردانیم */
function isCenterTextField(el: HTMLInputElement | HTMLTextAreaElement) {
  return el.classList.contains("field-text-center");
}

export function enforceRtlOnEmpty(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  localeDir: Dir,
  explicitDir?: Dir
) {
  if (!el || resolveFieldDir(localeDir, explicitDir) !== "rtl") return;
  const center = isCenterTextField(el);
  const apply = () => {
    el.setAttribute("dir", "rtl");
    el.style.direction = "rtl";
    el.style.textAlign = center ? "center" : "right";
  };
  apply();
  requestAnimationFrame(apply);
}

export function enforceRtlTextAlign(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  localeDir: Dir,
  explicitDir?: Dir
) {
  if (!el || resolveFieldDir(localeDir, explicitDir) !== "rtl") return;
  el.setAttribute("dir", "rtl");
  el.style.direction = "rtl";
  el.style.textAlign = isCenterTextField(el) ? "center" : "right";
}

/**
 * ref + همگام‌سازی dir برای فیلدهای متنی در localeهای RTL
 */
export function useRtlTextField<
  T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement,
>(
  localeDir: FieldDir,
  explicitDir?: FieldDir,
  value?: string | number | readonly string[] | null
) {
  const ref = useRef<T | null>(null);
  const fieldDir = resolveFieldDir(localeDir, explicitDir);
  const isRtl = fieldDir === "rtl";

  useEffect(() => {
    if (!isRtl) return;
    enforceRtlOnEmpty(ref.current, localeDir, explicitDir);
  }, [value, localeDir, explicitDir, isRtl]);

  const wrapChangeHandler = useCallback(
    <T extends HTMLInputElement | HTMLTextAreaElement>(
      handler?: ChangeEventHandler<T>
    ): ChangeEventHandler<T> =>
      (e: ChangeEvent<T>) => {
        handler?.(e);
        enforceRtlTextAlign(e.currentTarget, localeDir, explicitDir);
        enforceRtlOnEmpty(e.currentTarget, localeDir, explicitDir);
      },
    [localeDir, explicitDir]
  );

  /** فوکوس هم جهت را्णțăً RTL میکند تا کرسر از ابتدا (سمت چپ) شروع نشود */
  const wrapOnFocus = useCallback(
    <T extends HTMLInputElement | HTMLTextAreaElement>(
      handler?: FocusEventHandler<T>
    ): FocusEventHandler<T> =>
      (e: FocusEvent<T>) => {
        handler?.(e);
        enforceRtlOnEmpty(e.currentTarget, localeDir, explicitDir);
      },
    [localeDir, explicitDir]
  );

  const wrapOnBlur = useCallback(
    <T extends HTMLInputElement | HTMLTextAreaElement>(
      handler?: FocusEventHandler<T>
    ): FocusEventHandler<T> =>
      (e: FocusEvent<T>) => {
        handler?.(e);
        enforceRtlOnEmpty(e.currentTarget, localeDir, explicitDir);
      },
    [localeDir, explicitDir]
  );

  return {
    ref: ref as RefObject<T | null>,
    dir: fieldDir,
    rtlClass: isRtl ? RTL_FIELD_CLASS : LTR_FIELD_CLASS,
    /** هم‌تراز با اسکریپت/SSR فیلدهای RTL — جلوگیری از hydration mismatch */
    rtlListenerProps: { "data-rtl-listener": "true" } as const,
    wrapOnChange: wrapChangeHandler,
    wrapOnInput: wrapChangeHandler,
    wrapOnBlur,
    wrapOnFocus,
  };
}
