import type { KeyboardEvent as ReactKeyboardEvent } from "react";

const FOCUSABLE_FIELD_SELECTOR = [
  'input:not([type="hidden"]):not([disabled]):not([readonly])',
  "textarea:not([disabled]):not([readonly])",
  "select:not([disabled])",
  'button:not([disabled]):not([type="submit"])',
].join(", ");

function isVisibleField(element: HTMLElement): boolean {
  if (element.closest('[aria-hidden="true"]')) return false;
  return element.getClientRects().length > 0;
}

function resolveFieldContainer(element: HTMLElement): ParentNode {
  return (
    element.closest("form") ??
    element.closest("[data-field-menu-boundary]") ??
    element.closest("[data-form-field-group]") ??
    document
  );
}

/** فوکوس روی فیلد بعدی در همان فرم/پنل */
export function focusNextFormField(element: HTMLElement): boolean {
  const container = resolveFieldContainer(element);
  const fields = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_FIELD_SELECTOR)
  ).filter(isVisibleField);

  const index = fields.indexOf(element);
  if (index < 0 || index >= fields.length - 1) return false;

  fields[index + 1].focus();
  return true;
}

/** Enter (و Tab بومی) — رفتن به فیلد بعدی؛ در textarea با Shift+Enter خط جدید */
export function handleFormFieldEnterKey(
  event: ReactKeyboardEvent<HTMLElement>
): void {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

  const target = event.currentTarget;

  if (target instanceof HTMLTextAreaElement && event.shiftKey) return;

  if (target instanceof HTMLButtonElement && target.type === "submit") return;

  if (focusNextFormField(target)) {
    event.preventDefault();
  }
}

/**
 * فوکوس روی اولین فیلد خالیِ قابل‌ویرایش داخل یک ریشه (مثلاً فرم ویرایش).
 *
 * اگر همهٔ فیلدها پر باشند، `fallbackSelector` تعیین می‌کند کجا فوکوس برود
 * (مثلاً فیلد نام در فرم ویرایش کاربر) و در نبود آن، اولین فیلد قابل‌ویرایش.
 * فیلدهای مخفی/غیرفعال/فقط‌خواندنی و فیلدهای دیده‌نشده (تب/آکاردئون بسته) رد می‌شوند.
 *
 * @returns فیلدی که فوکوس گرفت، یا null اگر فیلدی پیدا نشد.
 */
export function focusFirstEmptyFormField(
  root: ParentNode | null,
  /** انتخابگر فیلدی که در حالت «همه پر» باید فوکوس بگیرد */
  fallbackSelector?: string
): HTMLElement | null {
  if (!root) return null;

  const fields = Array.from(
    root.querySelectorAll<HTMLElement>(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([disabled]):not([readonly]), textarea:not([disabled]):not([readonly])'
    )
  ).filter(isVisibleField);

  const empty = fields.find((field) => {
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      return !field.value.trim();
    }
    return true;
  });

  const fallback = fallbackSelector
    ? fields.find((field) => field.matches(fallbackSelector))
    : undefined;
  const target = empty ?? fallback ?? fields[0] ?? null;
  target?.focus();
  return target;
}
