"use client";

import { Icon } from "@/components/atoms/Icon";
import { formatIntegerDigits } from "@/lib/i18n/format";
import type { LocaleCode } from "@/types";

export interface PosInvoicesTabButtonProps {
  count: number;
  locale: LocaleCode;
  onOpen: () => void;
  t: (key: string) => string;
}

/** دکمهٔ «فاکتورهای امروز» در نوار بالای POS (دسکتاپ) */
export function PosInvoicesTabButton({ count, locale, onOpen, t }: PosInvoicesTabButtonProps) {
  return (
    <div className="flex h-[70px] flex-col gap-1.5 max-lg:hidden">
      <span className="w-full shrink-0 whitespace-nowrap text-center font-dana-medium text-sm text-zinc-700 dark:text-white">
        {t("admin.posInvoicesTab")}
      </span>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-0 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2 text-sm font-dana-demibold text-zinc-700 transition hover:border-orange-300/60 hover:bg-orange-50 dark:border-white/10 dark:bg-zinc-800 dark:text-white dark:hover:bg-orange-500/10"
      >
        <Icon name="document-text" className="h-4 w-4" />
        مشاهده
        {count > 0 && (
          <span className="badge-center rounded-full bg-orange-100 px-2 py-0.5 text-[11px] text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
            {formatIntegerDigits(count, locale)}
          </span>
        )}
      </button>
    </div>
  );
}
