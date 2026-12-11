import {
  downloadAdminTableListPdf,
  openAdminTableListPrintPreview,
  type AdminTableListPreviewLabels,
} from "@/lib/admin-table-list-preview";
import type { AdminTableListColumn } from "@/lib/admin-table-list-document";

export async function downloadAdminTableListExcel<T>(
  rows: T[],
  columns: AdminTableListColumn<T>[],
  labels: Pick<AdminTableListPreviewLabels, "title" | "empty">,
  filename = "list.xlsx"
): Promise<void> {
  // xlsx سنگین است و فقط هنگام Export لازم می‌شود - chunk جدا.
  const XLSX = await import("xlsx").catch(() => null);
  if (!XLSX) return;
  const sheetData: (string | number)[][] = [
    columns.map((c) => c.header),
    ...rows.map((row) => columns.map((c) => c.value(row))),
  ];

  if (rows.length === 0) {
    sheetData.push([labels.empty, ...columns.slice(1).map(() => "")]);
  }

  const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, labels.title.slice(0, 31));
  const safeName = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;
  XLSX.writeFile(workbook, safeName);
}

export { downloadAdminTableListPdf, openAdminTableListPrintPreview };
export type { AdminTableListPreviewLabels, AdminTableListColumn };
