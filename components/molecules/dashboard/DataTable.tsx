import type { ReactNode } from "react";

export type DataTableAlign = "start" | "center" | "end" | "left";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  /** تراز ستون؛ در غیر این صورت از align جدول استفاده می‌شود */
  align?: DataTableAlign;
  /** کلاس اضافه روی `<th>` و `<td>` این ستون */
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  emptyMessage?: string;
  /** تراز پیش‌فرض ستون‌های بدون align اختصاصی */
  align?: DataTableAlign;
  onRowClick?: (row: T) => void;
  /** کلاس روی wrapper جدول (مثلاً حذف border وقتی داخل پنل ثابت‌قد است) */
  wrapperClassName?: string;
  /** اسکرول افقی wrapper؛ پیش‌فرض true */
  scrollable?: boolean;
  /** کلاس اضافه روی `<table>` (مثلاً `min-w-0` برای جدول فشرده) */
  tableClassName?: string;
  /** فشرده‌تر — padding کمتر سلول‌ها */
  compact?: boolean;
  /** جهت ستون‌ها (مثلاً از locale: fa/ar=rtl، en=ltr) */
  dir?: "ltr" | "rtl";
  /** هدر جدول هنگام اسکرول عمودی ثابت بماند */
  stickyHeader?: boolean;
  /**
   * وقتی داده‌ای نیست، به‌جای پیام تنها، خود جدول (با هدر ستون‌ها) رندر شود و
   * پیام در یک ردیف تمام‌عرض داخل بدنه بیاید. برای فهرست‌هایی که قاب/اسکرول
   * بیرونی‌شان باید همیشه دیده شود.
   */
  keepHeaderWhenEmpty?: boolean;
  /**
   * وقتی داده‌ای نیست، جدول تمام ارتفاع ظرف را پر کند تا پیام خالی در
   * وسطِ کادر (نه چسبیده به بالا) دیده شود. فقط با `keepHeaderWhenEmpty`.
   */
  fillHeightWhenEmpty?: boolean;
}

const CELL_CLASS =
  "px-5 py-3.5 align-middle text-zinc-700 dark:text-white";
const HEADER_CLASS =
  "px-5 py-3.5 align-middle font-dana-medium text-zinc-600 dark:text-gray-300 whitespace-nowrap";

const STICKY_HEADER_CELL_CLASS =
  "admin-table-sticky-th sticky top-0 z-20 bg-gray-50 dark:bg-zinc-800";

function columnAlignClass(align: DataTableAlign): string {
  switch (align) {
    case "center":
      return "text-center";
    case "left":
      return "text-left";
    case "end":
      return "text-end";
    case "start":
    default:
      return "text-start";
  }
}

function cellExtraClass(key: string, columnClassName?: string): string {
  if (key === "actions") {
    const hasExplicitWidth =
      columnClassName != null &&
      /\b(?:min-)?w-\[|\blg:(?:!)?(?:min-)?w-\[/.test(columnClassName);
    if (hasExplicitWidth) {
      return " max-lg:min-w-0 whitespace-nowrap";
    }
    return " max-lg:min-w-0 max-lg:w-[40%] lg:w-[28%] lg:min-w-[11rem] whitespace-nowrap";
  }
  if (key === "email") {
    return " dir-ltr";
  }
  return "";
}

/**
 * جدول داده‌های پنل مدیریت
 */
export function DataTable<T extends { id: number | string }>({
  columns,
  data,
  emptyMessage = "موردی یافت نشد.",
  align = "start",
  onRowClick,
  wrapperClassName = "",
  scrollable = true,
  tableClassName = "min-w-[32rem]",
  compact = false,
  dir,
  stickyHeader = false,
  keepHeaderWhenEmpty = false,
  fillHeightWhenEmpty = false,
}: DataTableProps<T>) {
  const cellPad = compact ? "px-2 py-2.5" : "px-5 py-3.5";
  const cellClass = compact
    ? `align-middle text-zinc-700 dark:text-white ${cellPad}`
    : `${CELL_CLASS}`;
  const headerClass = compact
    ? `align-middle font-dana-medium text-zinc-600 dark:text-gray-300 whitespace-nowrap ${cellPad}`
    : `${HEADER_CLASS}`;
  if (data.length === 0 && !keepHeaderWhenEmpty) {
    return (
      <p className="whitespace-pre-line text-center py-12 text-sm font-dana text-gray-500">
        {emptyMessage}
      </p>
    );
  }

  const wrapperOverflow =
    stickyHeader || !scrollable
      ? "overflow-visible"
      : "list-scroll-x overflow-x-auto";

  // پرکردن ارتفاع ظرف فقط در حالت خالی معنا دارد
  const fillHeight = fillHeightWhenEmpty && data.length === 0;

  // ردیف هدر — یک‌جا ساخته می‌شود تا در حالت خالی و پر تکرار نشود
  const headerRow = (
    <thead>
      <tr className={stickyHeader ? "" : "bg-gray-50 dark:bg-zinc-800"}>
        {columns.map((col, colIndex) => {
          const colAlign = col.align ?? align;
          const isFirstCol = colIndex === 0;
          const isLastCol = colIndex === columns.length - 1;
          const stickyCornerClass = stickyHeader
            ? `${isFirstCol ? " rounded-tr-2xl" : ""}${isLastCol ? " rounded-tl-2xl" : ""}`
            : "";
          return (
            <th
              key={col.key}
              className={`${headerClass}${stickyHeader ? ` ${STICKY_HEADER_CELL_CLASS}` : ""}${stickyCornerClass} ${columnAlignClass(colAlign)}${cellExtraClass(col.key, col.className)}${col.className ? ` ${col.className}` : ""}`}
            >
              {col.header}
            </th>
          );
        })}
      </tr>
    </thead>
  );

  /**
   * حالت خالی با پرکردن ارتفاع: هدر ارتفاع طبیعی خودش را دارد و پیام در
   * باقی‌ماندهٔ کادر وسط‌چین می‌شود. قبلاً `h-full` روی خود `<table>` بود و
   * مرورگر ارتفاع اضافه را بین سطرها (از جملههدر) پخش می‌کرد و هدر بلند می‌شد.
   */
  if (fillHeight) {
    return (
      <div
        className={`${wrapperOverflow} flex min-h-0 flex-1 flex-col rounded-2xl border border-gray-100 dark:border-white/10 ${wrapperClassName}`.trim()}
      >
        <table
          dir={dir}
          className={`w-full shrink-0 border-collapse text-sm font-dana ${tableClassName}`.trim()}
        >
          {headerRow}
        </table>
        <div
          className={`flex min-h-0 flex-1 items-center justify-center whitespace-pre-line border-t border-gray-100 px-5 py-12 text-center text-sm font-dana text-gray-500 dark:border-white/10${stickyHeader ? "" : ""}`}
        >
          {emptyMessage}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${wrapperOverflow} rounded-2xl border border-gray-100 dark:border-white/10 ${wrapperClassName}`.trim()}
    >
      <table
        dir={dir}
        className={`w-full border-collapse text-sm font-dana ${tableClassName}`.trim()}
      >
        {headerRow}
        <tbody>
          {data.length === 0 && (
            <tr>
              <td
                colSpan={columns.length}
                className={`${cellClass} text-center whitespace-pre-line py-12 text-sm font-dana text-gray-500${
                  stickyHeader ? " border-t border-gray-100 dark:border-white/10" : ""
                }`}
              >
                {emptyMessage}
              </td>
            </tr>
          )}
          {data.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`hover:bg-gray-50/50 dark:hover:bg-zinc-800/50 ${
                onRowClick ? "cursor-pointer" : ""
              }${stickyHeader ? "" : " border-t border-gray-100 dark:border-white/10"}`}
            >
              {columns.map((col) => {
                const colAlign = col.align ?? align;
                return (
                  <td
                    key={col.key}
                    className={`${cellClass} ${columnAlignClass(colAlign)}${cellExtraClass(col.key, col.className)}${col.className ? ` ${col.className}` : ""}${
                      stickyHeader
                        ? " border-t border-gray-100 dark:border-white/10"
                        : ""
                    }`}
                  >
                    {col.render(row)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
