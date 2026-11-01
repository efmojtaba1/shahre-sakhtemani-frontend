import { generateBarcodeSvg } from "@/lib/generate-barcode";
import type { LocaleCode } from "@/types";

export const ADMIN_TABLE_LIST_BODY_PADDING_PX = 50;
export const ADMIN_TABLE_LIST_TABLE_RADIUS_PX = 12;

export const ADMIN_TABLE_LIST_STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; }
  .admin-table-export {
    font-family: Tahoma, Arial, sans-serif;
    padding: ${ADMIN_TABLE_LIST_BODY_PADDING_PX}px;
    color: #18181b;
    background: #fff;
  }
  h1 {
    font-size: 18px;
    margin: 0 0 8px;
    text-align: center;
  }
  .meta {
    font-size: 12px;
    color: #71717a;
    margin: 0 0 20px;
    text-align: center;
  }
  .table-wrap {
    border-radius: ${ADMIN_TABLE_LIST_TABLE_RADIUS_PX}px;
    overflow: hidden;
    border: 1px solid #e4e4e7;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    background: #fff;
  }
  th, td {
    border: 1px solid #e4e4e7;
    padding: 10px 12px;
    text-align: right;
  }
  th { background: #f4f4f5; font-weight: 600; }
  tr:nth-child(even) td { background: #fafafa; }
  th.col-center, td.col-center { text-align: center; }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid #e4e4e7;
  }
  .toolbar p {
    margin: 0;
    font-size: 12px;
    color: #71717a;
    flex: 1;
    min-width: 200px;
  }
  .toolbar button {
    font-family: inherit;
    font-size: 14px;
    cursor: pointer;
    border: none;
    border-radius: 10px;
    padding: 10px 20px;
    background: #fb923c;
    color: #18181b;
    font-weight: 600;
  }
  .toolbar button:hover { background: #f97316; }
  @media print {
    /* چاپ افقی A4 + تایپوگرافی فشرده تا خطوط جدول مثل پیش‌نمایش تک‌خطی بمانند */
    @page { size: A4 landscape; margin: 8mm; }
    .admin-table-export { padding: 12px; }
    .toolbar { display: none; }
    table { font-size: 12px; }
    th, td { padding: 7px 9px; }
  }
`;

export function escapeAdminListHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface AdminTableListColumn<T> {
  header: string;
  dir?: "ltr";
  align?: "center";
  value: (row: T) => string;
  /**
   * اگر ستون یک بارکد تصویری باشد، مقدار آن به‌جای متن به‌صورت
   * یک <img> با بارکد خطی رندر می‌شود.
   *
   * `value` همچنان مقدار عددی بارکد را برمی‌گرداند (برای Excel).
   */
  barcode?: boolean;
  /** ارتفاع خطوط بارکد به پیکسل — فقط با barcode:true */
  barcodeHeight?: number;
  /** ضخامت خطوط بارکد — فقط با barcode:true */
  barcodeWidth?: number;
}

/**
 * ساخت HTML سلول بارکد (تصویر خطی به‌صورت SVG data URL).
 *
 * در جستجوی آنلاین جا نمی‌گیرد — باید قبل از رندر ساخته شود.
 */
function buildBarcodeCellHtml(value: string, height: number, barWidth: number): string {
  const text = value.trim();
  if (!text) {
    return `<td dir="ltr" style="color:#9ca3af">—</td>`;
  }
  const svg = generateBarcodeSvg(text, {
    height,
    width: barWidth,
    fontSize: 10,
    margin: 2,
    displayValue: true,
  });
  if (!svg) {
    return `<td dir="ltr">${escapeAdminListHtml(text)}</td>`;
  }
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return `<td dir="ltr" class="col-center"><img src="${dataUrl}" alt="${escapeAdminListHtml(text)}" style="max-height:${height + 18}px;width:auto" /></td>`;
}

export function buildAdminTableListTableRowsHtml<T>(
  rows: T[],
  columns: AdminTableListColumn<T>[],
  emptyLabel: string
): string {
  if (rows.length === 0) {
    return `<tr><td colspan="${columns.length}" style="text-align:center;padding:16px;color:#666">${escapeAdminListHtml(emptyLabel)}</td></tr>`;
  }

  return rows
    .map((row) => {
      const cells = columns
        .map((col) => {
          if (col.barcode) {
            return buildBarcodeCellHtml(
              col.value(row),
              col.barcodeHeight ?? 34,
              col.barcodeWidth ?? 1.6
            );
          }
          const classAttr =
            col.align === "center" ? ' class="col-center"' : "";
          const dirAttr = col.dir === "ltr" ? ' dir="ltr"' : "";
          return `<td${dirAttr}${classAttr}>${escapeAdminListHtml(col.value(row))}</td>`;
        })
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");
}

export function buildAdminTableListDocumentHtml<T>(options: {
  title: string;
  metaLine: string;
  columns: AdminTableListColumn<T>[];
  rows: T[];
  locale: LocaleCode;
  empty: string;
  toolbarHtml?: string;
}): string {
  const lang = options.locale === "fa" ? "fa" : options.locale === "ar" ? "ar" : "en";
  const dir =
    options.locale === "fa" || options.locale === "ar" ? "rtl" : "ltr";
  const tableRows = buildAdminTableListTableRowsHtml(
    options.rows,
    options.columns,
    options.empty
  );
  const headerCells = options.columns
    .map((col) => {
      const classAttr =
        col.align === "center" ? ' class="col-center"' : "";
      return `<th${classAttr}>${escapeAdminListHtml(col.header)}</th>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeAdminListHtml(options.title)}</title>
  <style>${ADMIN_TABLE_LIST_STYLES}</style>
</head>
<body>
  <div class="admin-table-export">
    ${options.toolbarHtml ?? ""}
    <h1>${escapeAdminListHtml(options.title)}</h1>
    <p class="meta">${escapeAdminListHtml(options.metaLine)}</p>
    <div class="table-wrap">
      <table>
        <thead><tr>${headerCells}</tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}
