import * as XLSX from "xlsx";
import {
  downloadAdminProductsListPdf,
  type AdminProductsListPreviewLabels,
} from "@/lib/admin-products-list-preview";
import { formatAdminListPriceText } from "@/lib/admin-products-list-document";
import type { LocaleCode } from "@/types";
import type { AdminProductRow } from "@/types/admin-product";

export interface ExportProductsLabels
  extends AdminProductsListPreviewLabels {
  /** همان metaLine — برای سازگاری با فراخوانی‌های قدیمی */
  exportedAt: string;
}

/** دانلود لیست محصولات به‌صورت فایل Excel (.xlsx) */
export function downloadAdminProductsExcel(
  rows: AdminProductRow[],
  labels: ExportProductsLabels,
  locale: LocaleCode,
  statusLabel: (status: AdminProductRow["status"]) => string,
  formatAmount: (price: number) => string,
  filename = "products-list.xlsx"
): void {
  const sheetData: (string | number)[][] = [
    [labels.name, labels.sku, labels.price, labels.stock, labels.status],
    ...rows.map((row) => [
      row.name,
      row.sku,
      formatAdminListPriceText(formatAmount(row.price), locale),
      row.stock,
      statusLabel(row.status),
    ]),
  ];

  if (rows.length === 0) {
    sheetData.push([labels.empty, "", "", "", ""]);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, labels.title.slice(0, 31));
  const safeName = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

/** دانلود PDF — همان پیش‌نمایش چاپ */
export async function downloadAdminProductsPdf(
  rows: AdminProductRow[],
  labels: ExportProductsLabels,
  locale: LocaleCode,
  statusLabel: (status: AdminProductRow["status"]) => string,
  formatAmount: (price: number) => string,
  filename = "products-list.pdf"
): Promise<void> {
  await downloadAdminProductsListPdf(
    rows,
    {
      ...labels,
      metaLine: labels.exportedAt,
    },
    locale,
    statusLabel,
    formatAmount,
    filename
  );
}
