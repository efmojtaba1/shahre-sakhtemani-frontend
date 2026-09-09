/** پیام کاربر در گفتگوی تیکت */
export const TICKET_USER_MESSAGE_BUBBLE_CLASS =
  "max-w-[min(100%,34rem)] rounded-2xl rounded-se-sm border border-orange-300/35 bg-orange-300/12 px-4 py-3 text-sm font-dana leading-7 text-zinc-700 shadow-sm dark:border-orange-300/25 dark:bg-orange-300/10 dark:text-zinc-100";

export const TICKET_MESSAGE_META_CLASS =
  "mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-dana";

export const TICKET_PRIORITY_STYLES: Record<string, string> = {
  low: "bg-gray-100 text-gray-600 dark:bg-zinc-700 dark:text-gray-300",
  medium:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  high: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
};
