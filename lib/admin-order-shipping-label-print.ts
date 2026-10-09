import {
  buildShippingLabelsPrintHtml,
  type ShippingLabelPrintLabels,
  type ShippingLabelRow,
} from "@/lib/admin-order-shipping-label";
import { openHtmlPreview } from "@/lib/open-html-preview";
import { queryFetch } from "@/lib/query/fetcher";
import type { AdminOrderDetail } from "@/types/admin-order";
import type { LocaleCode } from "@/types";

function toLabelRow(order: AdminOrderDetail): ShippingLabelRow {
  return {
    order_number: order.order_number,
    barcode: order.barcode,
    customer: order.customer,
    shipping_address: order.shipping_address,
    recipient_mobile: order.recipient_mobile,
    tracking_code: order.tracking_code,
    items_count:
      order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0,
  };
}

async function fetchOrderDetail(
  orderNumber: string
): Promise<AdminOrderDetail | null> {
  try {
    const res = await queryFetch<{ data?: AdminOrderDetail }>(
      `/backend/admin/orders/${encodeURIComponent(orderNumber)}`
    );
    return res.data ?? null;
  } catch {
    return null;
  }
}

export async function openShippingLabelsPrintPreview(
  rows: ShippingLabelRow[],
  labels: ShippingLabelPrintLabels,
  locale: LocaleCode
): Promise<void> {
  const html = await buildShippingLabelsPrintHtml({ rows, labels, locale });
  openHtmlPreview(html);
}

export async function printShippingLabelForOrder(
  orderNumber: string,
  labels: ShippingLabelPrintLabels,
  locale: LocaleCode
): Promise<boolean> {
  const detail = await fetchOrderDetail(orderNumber);
  if (!detail) return false;
  openShippingLabelsPrintPreview([toLabelRow(detail)], labels, locale);
  return true;
}

export async function printShippingLabelsForOrders(
  orderNumbers: string[],
  labels: ShippingLabelPrintLabels,
  locale: LocaleCode
): Promise<{ printed: number; failed: number }> {
  const results = await Promise.all(
    orderNumbers.map((orderNumber) => fetchOrderDetail(orderNumber))
  );
  const rows = results
    .filter((order): order is AdminOrderDetail => order != null)
    .map(toLabelRow);

  if (rows.length > 0) {
    openShippingLabelsPrintPreview(rows, labels, locale);
  }

  return {
    printed: rows.length,
    failed: orderNumbers.length - rows.length,
  };
}
