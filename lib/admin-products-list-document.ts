import { generateBarcodeSvg } from "@/lib/generate-barcode";
import type { LocaleCode } from "@/types";
import type { AdminProductRow } from "@/types/admin-product";

export const ADMIN_PRODUCTS_LIST_BODY_PADDING_PX = 50;
export const ADMIN_PRODUCTS_LIST_TABLE_RADIUS_PX = 12;
export const ADMIN_PRODUCTS_LIST_PRICE_GAP_EM = 0.65;

export const ADMIN_PRODUCTS_LIST_STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; }
  .admin-products-export {
    font-family: Tahoma, Arial, sans-serif;
    padding: ${ADMIN_PRODUCTS_LIST_BODY_PADDING_PX}px;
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
    border-radius: ${ADMIN_PRODUCTS_LIST_TABLE_RADIUS_PX}px;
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
  th.col-sku, td.col-sku,
  th.col-price, td.col-price,
  th.col-stock, td.col-stock,
  th.col-status, td.col-status {
    text-align: center;
  }
  .col-price-fa .col-price-inner {
    display: inline-flex;
    flex-direction: row;
    direction: ltr;
    align-items: center;
    justify-content: center;
    gap: ${ADMIN_PRODUCTS_LIST_PRICE_GAP_EM}em;
    white-space: nowrap;
  }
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
    .admin-products-export { padding: 12px; }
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

/** متن قیمت برای Excel — فارسی: فاصله بیشتر بین عدد و تومان */
export function formatAdminListPriceText(
  formattedMoney: string,
  locale: LocaleCode
): string {
  if (locale !== "fa") return formattedMoney;

  const lastSpace = formattedMoney.lastIndexOf(" ");
  if (lastSpace <= 0) return formattedMoney;

  const amount = formattedMoney.slice(0, lastSpace);
  const unit = formattedMoney.slice(lastSpace + 1);
  /* LTR: تومان سمت چپ عدد */
  return `\u200E${unit}\u2003${amount}`;
}

/** سلول قیمت — فارسی: تومان با فاصله در سمت چپ عدد */
export function buildAdminListPriceCell(
  formattedMoney: string,
  locale: LocaleCode
): string {
  if (locale !== "fa") {
    return `<td dir="ltr" class="col-price">${escapeAdminListHtml(formattedMoney)}</td>`;
  }

  const lastSpace = formattedMoney.lastIndexOf(" ");
  if (lastSpace <= 0) {
    return `<td dir="rtl" class="col-price">${escapeAdminListHtml(formattedMoney)}</td>`;
  }

  const amount = formattedMoney.slice(0, lastSpace);
  const unit = formattedMoney.slice(lastSpace + 1);
  return `<td dir="rtl" class="col-price col-price-fa"><span class="col-price-inner"><span class="price-unit">${escapeAdminListHtml(unit)}</span><span class="price-amount">${escapeAdminListHtml(amount)}</span></span></td>`;
}

export interface AdminProductsListColumnLabels {
  name: string;
  sku: string;
  price: string;
  stock: string;
  status: string;
  empty: string;
  /** ستون بارکد — اختیاری؛ فقط اگر products بارکد داشته باشند نمایش داده می‌شود */
  barcode?: string;
}

export function buildAdminProductsListTableRowsHtml(
  rows: AdminProductRow[],
  labels: AdminProductsListColumnLabels,
  locale: LocaleCode,
  statusLabel: (status: AdminProductRow["status"]) => string,
  formatAmount: (price: number) => string
): string {
  const hasBarcode = rows.some((row) => row.barcode);

  if (rows.length === 0) {
    return `<tr><td colspan="${hasBarcode ? 6 : 5}" style="text-align:center;padding:16px;color:#666">${escapeAdminListHtml(labels.empty)}</td></tr>`;
  }

  return rows
    .map((row) => {
      const barcodeCell = hasBarcode
        ? buildProductBarcodeCellHtml(row.barcode)
        : "";
      return `
        <tr>
          <td>${escapeAdminListHtml(row.name)}</td>
          <td dir="ltr" class="col-sku">${escapeAdminListHtml(row.sku ?? "")}</td>
                    ${buildAdminListPriceCell(formatAmount(row.price ?? 0), locale)}
                    <td dir="ltr" class="col-stock">${escapeAdminListHtml(String(row.stock ?? 0))}</td>
          <td class="col-status">${escapeAdminListHtml(statusLabel(row.status))}</td>${barcodeCell}
        </tr>`;
    })
    .join("");
}

/** سلول بارکد محصول برای خروجی چاپ/PDF */
function buildProductBarcodeCellHtml(barcode?: string | null): string {
  const text = (barcode ?? "").trim();
  if (!text) {
    return `<td dir="ltr" class="col-barcode" style="text-align:center;color:#9ca3af">—</td>`;
  }
  const svg = generateBarcodeSvg(text, {
    height: 34,
    width: 1.6,
    fontSize: 10,
    margin: 2,
    displayValue: true,
  });
  if (!svg) {
    return `<td dir="ltr" class="col-barcode" style="text-align:center">${escapeAdminListHtml(text)}</td>`;
  }
  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return `<td dir="ltr" class="col-barcode" style="text-align:center"><img src="${dataUrl}" alt="${escapeAdminListHtml(text)}" style="max-height:52px;width:auto" /></td>`;
}

export function buildAdminProductsListHeaderHtml(
  labels: AdminProductsListColumnLabels,
  hasBarcode: boolean
): string {
  const barcodeHeader = labels.barcode ?? "بارکد";
  return `<tr>
            <th>${escapeAdminListHtml(labels.name)}</th>
            <th class="col-sku">${escapeAdminListHtml(labels.sku)}</th>
            <th class="col-price">${escapeAdminListHtml(labels.price)}</th>
            <th class="col-stock">${escapeAdminListHtml(labels.stock)}</th>
            <th class="col-status">${escapeAdminListHtml(labels.status)}</th>
            ${hasBarcode ? `<th class="col-barcode" style="text-align:center">${escapeAdminListHtml(barcodeHeader)}</th>` : ""}
          </tr>`;
}

export function buildAdminProductsListDocumentHtml(options: {
  title: string;
  metaLine: string;
  labels: AdminProductsListColumnLabels;
  rows: AdminProductRow[];
  locale: LocaleCode;
  statusLabel: (status: AdminProductRow["status"]) => string;
  formatAmount: (price: number) => string;
  toolbarHtml?: string;
  onLoadScript?: string;
}): string {
  const tableRows = buildAdminProductsListTableRowsHtml(
    options.rows,
    options.labels,
    options.locale,
    options.statusLabel,
    options.formatAmount
  );
  const hasBarcode = options.rows.some((row) => row.barcode);
  const headerCells = buildAdminProductsListHeaderHtml(options.labels, hasBarcode);

  return `<!DOCTYPE html>
<html lang="${options.locale === "fa" ? "fa" : "en"}" dir="${options.locale === "fa" ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <title>${escapeAdminListHtml(options.title)}</title>
  <style>${ADMIN_PRODUCTS_LIST_STYLES}</style>
</head>
<body>
  <div class="admin-products-export">
    ${options.toolbarHtml ?? ""}
    <h1>${escapeAdminListHtml(options.title)}</h1>
    <p class="meta">${escapeAdminListHtml(options.metaLine)}</p>
    <div class="table-wrap">
      <table>
        <thead>
          ${headerCells}
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  </div>
  ${options.onLoadScript ?? ""}
</body>
</html>`;
}

/** ساخت DOM برای html2pdf — فقط محتوای export */
export function buildAdminProductsListExportElement(html: string): HTMLElement {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const root = document.createElement("div");
  root.dir = parsed.documentElement.getAttribute("dir") ?? "rtl";
  root.lang = parsed.documentElement.getAttribute("lang") ?? "fa";
  root.style.width = "1123px";
  root.style.background = "#fff";

  const styleEl = parsed.querySelector("style");
  if (styleEl?.textContent) {
    const style = document.createElement("style");
    style.textContent = styleEl.textContent;
    root.appendChild(style);
  }

  const exportBlock = parsed.querySelector(".admin-products-export");
  if (exportBlock) {
    root.appendChild(exportBlock.cloneNode(true));
  } else {
    root.appendChild(parsed.body.cloneNode(true));
  }

  return root;
}
