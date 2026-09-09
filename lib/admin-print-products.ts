import {
  downloadAdminProductsListPdf,
  openAdminProductsListPrintPreview,
  type AdminProductsListPreviewLabels,
} from "@/lib/admin-products-list-preview";
import type { LocaleCode } from "@/types";
import type { AdminProductRow } from "@/types/admin-product";

export type PrintProductsLabels = AdminProductsListPreviewLabels;

/** پیش‌نمایش چاپ لیست محصولات فیلترشده در تب جدید */
export function printAdminProductsList(
  rows: AdminProductRow[],
  labels: PrintProductsLabels,
  locale: LocaleCode,
  statusLabel: (status: AdminProductRow["status"]) => string,
  formatAmount: (price: number) => string
): void {
  openAdminProductsListPrintPreview(
    rows,
    labels,
    locale,
    statusLabel,
    formatAmount
  );
}

export { downloadAdminProductsListPdf };
