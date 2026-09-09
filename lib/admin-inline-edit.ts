/** استایل فیلد ویرایش درون‌جدول — بدون رینگ فوکوس، حاشیه مثل حالت عادی */
export const INLINE_TABLE_EDIT_INPUT_CLASS =
  "mx-auto block w-full max-w-[14rem] rounded-lg border border-gray-200 dark:border-white/10 bg-white dark:bg-zinc-800 px-3 py-1.5 text-sm font-dana text-zinc-700 dark:text-white text-center outline-none focus:outline-none focus:ring-0 focus:border-gray-200 dark:focus:border-white/10";

export function focusInlineEditInput(
  input: HTMLInputElement | null | undefined
) {
  if (!input) return;
  input.focus({ preventScroll: true });
  const len = input.value.length;
  input.setSelectionRange(len, len);
}
