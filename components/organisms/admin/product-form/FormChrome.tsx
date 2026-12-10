"use client";

import { PRODUCT_TAB_TEXT } from "./form-classes";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";
import { ADMIN_USER_CREATE_ACTION_BUTTON_CLASS } from "@/lib/admin-user-panel-layout";

export function SubmitSummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="shrink-0 text-sm font-dana-medium text-gray-500 dark:text-gray-400">
        {label}
      </dt>
      <dd className="text-sm font-dana text-zinc-700 dark:text-white sm:text-end">
        {value}
      </dd>
    </div>
  );
}

/**
 * دکمه‌های «قبلی/بعدی» در انتهای فرم — بین تب‌ها جابه‌جا می‌شود.
 * در تب اول فقط «بعدی» نشان داده می‌شود؛ در بقیه هر دو نمایش داده می‌شوند.
 */

export function TabNavButtons({
  current,
  onGo,
  locale,
}: {
  current: number;
  onGo: (tab: number) => void;
  locale: "fa" | "en" | "ar";
}) {
  const prev = current - 1;
  const next = current + 1;
  const hasPrev = prev >= 1;
  const hasNext = next <= 6;
  return (
    <div
      className={`mt-auto grid min-w-0 shrink-0 gap-2 pt-3 ${
        hasPrev ? "grid-cols-2" : "grid-cols-1"
      }`}
    >
      {hasPrev ? (
        <button
          type="button"
          onClick={() => onGo(prev)}
          className={`${ADMIN_SECONDARY_ACTION_CLASS} w-full justify-center`}
        >
          {PRODUCT_TAB_TEXT.previous[locale]}
        </button>
      ) : null}
      {hasNext ? (
          <button
            type="button"
            onClick={() => onGo(next)}
            className={
              hasPrev
                ? `${ADMIN_SECONDARY_ACTION_CLASS} w-full justify-center`
                : `${ADMIN_USER_CREATE_ACTION_BUTTON_CLASS} w-full justify-center`
            }
          >
          {PRODUCT_TAB_TEXT.continue[locale]}
        </button>
      ) : null}
    </div>
  );
}

