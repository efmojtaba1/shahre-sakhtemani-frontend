import { openHtmlPreview } from "@/lib/open-html-preview";
import type { MockShipment } from "@/data/mock-panel-data";

export interface PrintShipmentsLabels {
  title: string;
  order: string;
  supplier: string;
  tracking: string;
  status: string;
  empty: string;
  printedAt: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** باز کردن پنجره چاپ برای لیست مرسولات فیلترشده */
export function printAdminShipmentsList(
  rows: MockShipment[],
  labels: PrintShipmentsLabels,
  statusLabel: (status: string) => string
): void {
  const tableRows =
    rows.length === 0
      ? `<tr><td colspan="4" style="text-align:center;padding:16px;color:#666">${escapeHtml(labels.empty)}</td></tr>`
      : rows
          .map(
            (row) => `
        <tr>
          <td dir="ltr">${escapeHtml(row.order_number)}</td>
          <td>${escapeHtml(row.supplier)}</td>
          <td dir="ltr">${escapeHtml(row.tracking)}</td>
          <td>${escapeHtml(statusLabel(row.status))}</td>
        </tr>`
          )
          .join("");

  const html = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(labels.title)}</title>
  <style>
    body { font-family: Tahoma, Arial, sans-serif; padding: 24px; color: #18181b; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    p { font-size: 12px; color: #71717a; margin: 0 0 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { border: 1px solid #e4e4e7; padding: 10px 12px; text-align: right; }
    th { background: #f4f4f5; font-weight: 600; }
    tr:nth-child(even) td { background: #fafafa; }
    @media print {
      @page { size: A4 landscape; margin: 8mm; }
      body { padding: 12px; }
      table { font-size: 12px; }
      th, td { padding: 7px 9px; }
    }
  </style>
</head>
<body>
  <h1>${escapeHtml(labels.title)}</h1>
  <p>${escapeHtml(labels.printedAt)}</p>
  <table>
    <thead>
      <tr>
        <th>${escapeHtml(labels.order)}</th>
        <th>${escapeHtml(labels.supplier)}</th>
        <th>${escapeHtml(labels.tracking)}</th>
        <th>${escapeHtml(labels.status)}</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
  </table>
</body>
</html>`;

  const printWindow = openHtmlPreview(html);
  if (!printWindow) return;
  printWindow.addEventListener(
    "load",
    () => {
      printWindow.focus();
      printWindow.print();
    },
    { once: true }
  );
}
