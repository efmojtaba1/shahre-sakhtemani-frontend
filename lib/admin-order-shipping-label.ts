import { escapeAdminListHtml } from "@/lib/admin-table-list-document";
import { generateBarcodeSvg } from "@/lib/generate-barcode";
import { generateQrDataUrl } from "@/lib/generate-qr";
import type { LocaleCode } from "@/types";

export interface ShippingLabelRow {
  order_number: string;
  barcode?: string | null;
  customer: string;
  shipping_address?: string | null;
  recipient_mobile?: string | null;
  tracking_code?: string | null;
  items_count?: number;
}

export interface ShippingLabelPrintLabels {
  title: string;
  metaLine: string;
  senderTitle: string;
  senderName: string;
  recipientTitle: string;
  mobileTitle: string;
  addressTitle: string;
  orderNumberTitle: string;
  trackingTitle: string;
  itemsTitle: string;
  barcodeTitle: string;
  noAddress: string;
  noTracking: string;
  printNow: string;
  previewHint: string;
  empty: string;
}

const LABEL_STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; background: #fff; color: #18181b; }
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
    padding: 16px 20px;
    border-bottom: 1px solid #e4e4e7;
    font-family: Tahoma, Arial, sans-serif;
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
  .sheet {
    font-family: Tahoma, Arial, sans-serif;
    padding: 12px;
  }
  .label {
    width: 100mm;
    min-height: 140mm;
    border: 2px dashed #d4d4d8;
    border-radius: 8px;
    padding: 14px 16px;
    margin: 0 auto 16px;
    page-break-after: always;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .label:last-child { page-break-after: auto; }
  .label-header {
    border-bottom: 2px solid #18181b;
    padding-bottom: 8px;
    margin-bottom: 4px;
  }
  .shop-name {
    font-size: 15px;
    font-weight: 700;
    margin: 0 0 4px;
  }
  .label-title {
    font-size: 11px;
    color: #71717a;
    margin: 0;
  }
  .field { margin: 0; }
  .field-label {
    font-size: 11px;
    color: #71717a;
    margin: 0 0 2px;
  }
  .field-value {
    font-size: 14px;
    font-weight: 600;
    margin: 0;
    line-height: 1.5;
    word-break: break-word;
  }
  .field-value.ltr {
    direction: ltr;
    unicode-bidi: plaintext;
    text-align: left;
  }
  .address-value {
    font-size: 16px;
    font-weight: 700;
    line-height: 1.6;
  }
  .order-block {
    margin-top: auto;
    padding-top: 10px;
    border-top: 1px solid #e4e4e7;
  }
  .barcode-block {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-top: 6px;
    padding: 8px 10px;
    background: #fff;
    border: 1px solid #e4e4e7;
    border-radius: 8px;
  }
  .barcode-block .barcode-linear {
    flex: 1;
    min-width: 0;
  }
  .barcode-block .barcode-linear svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .barcode-block .qr {
    width: 88px;
    height: 88px;
    flex: none;
    image-rendering: pixelated;
  }
  @media print {
    .no-print { display: none !important; }
    .sheet { padding: 0; }
    .label {
      margin: 0 auto;
      border-color: #a1a1aa;
    }
  }
`;

function displayField(value?: string | number | null, fallback = "—"): string {
  if (value === undefined || value === null) return fallback;
  const text = String(value).trim();
  return text ? escapeAdminListHtml(text) : fallback;
}

/**
 * ساخت بلاک بارکد قابل اسکن برای یک لیبل.
 *
 * شامل دو نماد:
 *  - خطی (EAN-13 برای محصول / Code128 برای کدهای دیگر): برای بارکدخوان‌های سخت‌افزاری.
 *  - QR: برای دوربین گوشی (رشته کامل بدون حذف کاراکتر).
 *
 * انتخاب نماد خطی خودکار است: ۱۳ رقم → EAN-13، در غیر این صورت Code128.
 *
 * هر دو نماد مقدار یکسانی را برمی‌گردانند که با اسکنر داخلی پروژه
 * (BarcodeDetector) و با کد بارکد دیتابیس تطابق دارد.
 */
async function buildBarcodeBlock(
  barcode: string | undefined | null
): Promise<string> {
  const value = barcode?.trim();
  if (!value) return "";

  const barcodeSvg = generateBarcodeSvg(value) ?? "";
  const qrDataUrl = await generateQrDataUrl(value, { size: 320, margin: 1 });
  const qrHtml = qrDataUrl
    ? `<img class="qr" src="${qrDataUrl}" alt="QR ${escapeAdminListHtml(
        value
      )}" width="88" height="88" />`
    : "";

  return `
      <div class="barcode-block">
        <div class="barcode-linear">${barcodeSvg}</div>
        ${qrHtml}
      </div>`;
}

async function buildLabelHtml(
  row: ShippingLabelRow,
  labels: ShippingLabelPrintLabels
): Promise<string> {
  const address = row.shipping_address?.trim()
    ? escapeAdminListHtml(row.shipping_address.trim())
    : escapeAdminListHtml(labels.noAddress);
  const tracking = row.tracking_code?.trim()
    ? escapeAdminListHtml(row.tracking_code.trim())
    : escapeAdminListHtml(labels.noTracking);
  const itemsText =
    row.items_count != null && row.items_count > 0
      ? escapeAdminListHtml(String(row.items_count))
      : "—";

  return `
    <article class="label">
      <header class="label-header">
        <p class="shop-name">${escapeAdminListHtml(labels.senderName)}</p>
        <p class="label-title">${escapeAdminListHtml(labels.senderTitle)}</p>
      </header>
      <div class="field">
        <p class="field-label">${escapeAdminListHtml(labels.recipientTitle)}</p>
        <p class="field-value">${displayField(row.customer)}</p>
      </div>
      <div class="field">
        <p class="field-label">${escapeAdminListHtml(labels.mobileTitle)}</p>
        <p class="field-value ltr">${displayField(row.recipient_mobile)}</p>
      </div>
      <div class="field">
        <p class="field-label">${escapeAdminListHtml(labels.addressTitle)}</p>
        <p class="field-value address-value">${address}</p>
      </div>
      <div class="order-block">
        <div class="field">
          <p class="field-label">${escapeAdminListHtml(labels.orderNumberTitle)}</p>
          <p class="field-value ltr">${displayField(row.order_number)}</p>
        </div>
        <div class="field">
          <p class="field-label">${escapeAdminListHtml(labels.barcodeTitle)}</p>
          <p class="field-value ltr">${displayField(row.barcode)}</p>
        </div>${await buildBarcodeBlock(row.barcode)}
        <div class="field">
          <p class="field-label">${escapeAdminListHtml(labels.trackingTitle)}</p>
          <p class="field-value ltr">${tracking}</p>
        </div>
        <div class="field">
          <p class="field-label">${escapeAdminListHtml(labels.itemsTitle)}</p>
          <p class="field-value ltr">${itemsText}</p>
        </div>
      </div>
    </article>`;
}

export async function buildShippingLabelsPrintHtml(options: {
  rows: ShippingLabelRow[];
  labels: ShippingLabelPrintLabels;
  locale: LocaleCode;
}): Promise<string> {
  const { rows, labels, locale } = options;
  const dir = locale === "fa" || locale === "ar" ? "rtl" : "ltr";
  const lang = locale;
  const toolbar =
    labels.previewHint || labels.printNow
      ? `
  <div class="toolbar no-print">
    <p>${escapeAdminListHtml(labels.previewHint)}</p>
    <button type="button" onclick="window.print()">${escapeAdminListHtml(labels.printNow)}</button>
  </div>`
      : "";

  const labelsHtml =
    rows.length > 0
      ? (await Promise.all(rows.map((row) => buildLabelHtml(row, labels)))).join(
          ""
        )
      : `<p style="text-align:center;font-family:Tahoma,Arial,sans-serif;color:#71717a;">${escapeAdminListHtml(labels.empty)}</p>`;

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeAdminListHtml(labels.title)}</title>
  <style>${LABEL_STYLES}</style>
</head>
<body>
  ${toolbar}
  <div class="sheet">
    ${labelsHtml}
  </div>
</body>
</html>`;
}
