import {
  buildAdminTableListDocumentHtml,
  escapeAdminListHtml,
  type AdminTableListColumn,
} from "@/lib/admin-table-list-document";
import type { LocaleCode } from "@/types";

export interface AdminTableListPreviewLabels {
  title: string;
  metaLine: string;
  empty: string;
  printNow?: string;
  previewHint?: string;
}

function buildPreviewToolbarHtml(labels: AdminTableListPreviewLabels): string {
  if (!labels.previewHint && !labels.printNow) return "";

  return `
  <div class="toolbar no-print">
    <p>${escapeAdminListHtml(labels.previewHint ?? "")}</p>
    <button type="button" onclick="window.print()">${escapeAdminListHtml(labels.printNow ?? "")}</button>
  </div>`;
}

export function buildAdminTableListPreviewHtml<T>(options: {
  rows: T[];
  columns: AdminTableListColumn<T>[];
  labels: AdminTableListPreviewLabels;
  locale: LocaleCode;
}): string {
  return buildAdminTableListDocumentHtml({
    title: options.labels.title,
    metaLine: options.labels.metaLine,
    columns: options.columns,
    rows: options.rows,
    locale: options.locale,
    empty: options.labels.empty,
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

export async function downloadAdminTableListPdf<T>(
  rows: T[],
  columns: AdminTableListColumn<T>[],
  labels: AdminTableListPreviewLabels,
  locale: LocaleCode,
  filename: string
): Promise<void> {
  const safeName = filename.endsWith(".pdf") ? filename : `${filename}.pdf`;
  const html = buildAdminTableListPreviewHtml({ rows, columns, labels, locale });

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
            ".admin-table-export"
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

export function openAdminTableListPrintPreview<T>(
  rows: T[],
  columns: AdminTableListColumn<T>[],
  labels: AdminTableListPreviewLabels,
  locale: LocaleCode
): void {
  const html = buildAdminTableListPreviewHtml({ rows, columns, labels, locale });

  // چاپ مستقیم از iframe مخفی — window.open حتی با کلیک مستقیم می‌تواند بلاک
  // یا خنثی شود و کاربر فقط «هیچ اتفاقی نیفتاد» ببیند؛ print از iframe مخفی
  // از popup blocker عبور می‌کند و دیالوگ چاپ (با پیش‌نمایش خودش) را می‌گشاید.
  const iframe = document.createElement("iframe");
  iframe.title = "admin-list-print";
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.cssText =
    "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none;z-index:-1";

  const cleanup = () => {
    window.clearTimeout(cleanupTimer);
    iframe.remove();
  };
  let cleanupTimer = 0;

  iframe.addEventListener(
    "load",
    () => {
      const frameWindow = iframe.contentWindow;
      const frameDoc = iframe.contentDocument;
      if (!frameWindow || !frameDoc) {
        cleanup();
        return;
      }

      frameWindow.addEventListener("afterprint", cleanup, { once: true });
      cleanupTimer = window.setTimeout(cleanup, 120_000);
      // همان انتظار مسیر PDF — رندر کامل سند پیش از فراخوانی print
      void waitAfterIframeLoad(frameDoc).then(() => {
        frameWindow.focus();
        frameWindow.print();
      });
    },
    { once: true }
  );

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}
