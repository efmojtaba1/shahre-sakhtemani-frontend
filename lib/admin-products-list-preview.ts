import {
  buildAdminProductsListDocumentHtml,
  escapeAdminListHtml,
  type AdminProductsListColumnLabels,
} from "@/lib/admin-products-list-document";
import { openHtmlPreview } from "@/lib/open-html-preview";
import type { LocaleCode } from "@/types";
import type { AdminProductRow } from "@/types/admin-product";

export interface AdminProductsListPreviewLabels
  extends AdminProductsListColumnLabels {
  title: string;
  /** خط متا — تاریخ چاپ/خروجی */
  metaLine: string;
  printNow?: string;
  previewHint?: string;
}

function buildPreviewToolbarHtml(labels: AdminProductsListPreviewLabels): string {
  if (!labels.previewHint && !labels.printNow) return "";

  return `
  <div class="toolbar no-print">
    <p>${escapeAdminListHtml(labels.previewHint ?? "")}</p>
    <button type="button" onclick="window.print()">${escapeAdminListHtml(labels.printNow ?? "")}</button>
  </div>`;
}

/** همان HTML پیش‌نمایش چاپ — مشترک بین پرینتر و PDF */
export function buildAdminProductsListPreviewHtml(options: {
  rows: AdminProductRow[];
  labels: AdminProductsListPreviewLabels;
  locale: LocaleCode;
  statusLabel: (status: AdminProductRow["status"]) => string;
  formatAmount: (price: number) => string;
}): string {
  return buildAdminProductsListDocumentHtml({
    title: options.labels.title,
    metaLine: options.labels.metaLine,
    labels: options.labels,
    rows: options.rows,
    locale: options.locale,
    statusLabel: options.statusLabel,
    formatAmount: options.formatAmount,
    toolbarHtml: buildPreviewToolbarHtml(options.labels),
  });
}

function waitAfterIframeLoad(doc: Document): Promise<void> {
  return new Promise((resolve) => {
    const done = () => setTimeout(resolve, 400);
    if (doc.readyState === "complete") {
      done();
      return;
    }
    doc.defaultView?.addEventListener("load", done, { once: true });
  });
}

/** رندر پیش‌نمایش داخل iframe و ساخت PDF — بدون خواندن استایل lab تیلویند صفحه اصلی */
async function renderPreviewToPdf(
  target: HTMLElement,
  iframeWin: Window,
  filename: string
): Promise<void> {
  const html2canvas = (await import("html2canvas")).default;

  void iframeWin;
  const canvas = await html2canvas(target, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: "#ffffff",
    scrollX: 0,
    scrollY: 0,
    onclone: (clonedDoc) => {
      clonedDoc.querySelectorAll('link[rel="stylesheet"]').forEach((node) => {
        node.remove();
      });
    },
  });

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const imgData = canvas.toDataURL("image/jpeg", 0.95);

  const pxToMm = 0.264583;
  const imgWmm = canvas.width * pxToMm;
  const imgHmm = canvas.height * pxToMm;
  const scale = Math.min(pageW / imgWmm, pageH / imgHmm);
  const w = imgWmm * scale;
  const h = imgHmm * scale;
  const x = (pageW - w) / 2;
  const y = 0;

  pdf.addImage(imgData, "JPEG", x, y, w, h);
  pdf.save(filename);
}

/**
 * دانلود PDF از همان سند HTML پیش‌نمایش چاپ (رندر داخل iframe مثل تب جدید)
 */
export async function downloadPreviewHtmlAsPdf(
  html: string,
  filename: string
): Promise<void> {
  const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;

  const iframe = document.createElement("iframe");
  iframe.setAttribute("title", "pdf-export");
  iframe.style.cssText =
    "position:fixed;left:-10000px;top:0;width:1123px;height:900px;border:0;visibility:hidden";
  // srcdoc به‌جای blob: — CSP سایت (frame-src) بلوب را بلاک می‌کند و
  // contentDocument تهی می‌شد؛ srcdoc سیاست والد را ارث می‌برد و باز می‌شود.
  iframe.srcdoc = html;

  await new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      iframe.remove();
    };

    iframe.onerror = () => {
      cleanup();
      reject(new Error("preview_iframe_failed"));
    };

    iframe.onload = () => {
      void (async () => {
        try {
          const iframeDoc = iframe.contentDocument;
          const iframeWin = iframe.contentWindow;
          if (!iframeDoc || !iframeWin) {
            throw new Error("preview_document_missing");
          }

          await waitAfterIframeLoad(iframeDoc);

          const toolbar = iframeDoc.querySelector(".toolbar") as HTMLElement | null;
          if (toolbar) toolbar.style.display = "none";

          const target = iframeDoc.querySelector(
            ".admin-products-export"
          ) as HTMLElement | null;
          if (!target) {
            throw new Error("preview_export_root_missing");
          }

          await renderPreviewToPdf(target, iframeWin, safeName);
          resolve();
        } catch (err) {
          reject(err);
        } finally {
          cleanup();
        }
      })();
    };

    document.body.appendChild(iframe);
  });
}

/** پیش‌نمایش چاپ در تب جدید */
export function openAdminProductsListPrintPreview(
  rows: AdminProductRow[],
  labels: AdminProductsListPreviewLabels,
  locale: LocaleCode,
  statusLabel: (status: AdminProductRow["status"]) => string,
  formatAmount: (price: number) => string
): void {
  const html = buildAdminProductsListPreviewHtml({
    rows,
    labels,
    locale,
    statusLabel,
    formatAmount,
  });
  const printWindow = openHtmlPreview(html);
  printWindow?.focus();
}

/** دانلود PDF — همان پیش‌نمایش چاپ */
export async function downloadAdminProductsListPdf(
  rows: AdminProductRow[],
  labels: AdminProductsListPreviewLabels,
  locale: LocaleCode,
  statusLabel: (status: AdminProductRow["status"]) => string,
  formatAmount: (price: number) => string,
  filename = "products-list.pdf"
): Promise<void> {
  const html = buildAdminProductsListPreviewHtml({
    rows,
    labels,
    locale,
    statusLabel,
    formatAmount,
  });
  await downloadPreviewHtmlAsPdf(html, filename);
}
