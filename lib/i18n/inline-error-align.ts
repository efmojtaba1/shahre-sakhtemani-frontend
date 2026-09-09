import type { FieldDir } from "@/hooks/use-rtl-text-field";

/** تراز placeholder خطای inline در input/textarea */
export function inlineErrorInputClass(localeDir: FieldDir): string {
  return localeDir === "rtl" ? "inline-error-rtl" : "inline-error-ltr";
}

/** تراز متن خطای inline در span / دکمه */
export function inlineErrorTextClass(localeDir: FieldDir): string {
  return localeDir === "rtl" ? "inline-error-rtl-text" : "inline-error-ltr-text";
}
