import type { MockAdminOrder } from "@/data/mock-panel-data";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import type { OrderStatus } from "@/types/models";

export type AdminOrderStatusFilter = "all" | OrderStatus;

export const ADMIN_ORDER_STATUS_FILTERS: AdminOrderStatusFilter[] = [
  "all",
  "pending",
  "on_hold",
  "processing",
  "shipped",
  "delivered",
  "completed",
  "canceled",
  "refunded",
  "failed",
];

export function filterAdminOrdersByStatus(
  orders: MockAdminOrder[],
  status: AdminOrderStatusFilter
): MockAdminOrder[] {
  if (status === "all") return orders;
  return orders.filter((order) => order.status === status);
}

export function filterAdminOrders(
  orders: MockAdminOrder[],
  query: string,
  statusLabel?: (status: string) => string
): MockAdminOrder[] {
  const q = normalizeAdminSearchText(query);
  if (!q) return orders;

  return orders.filter((order) => {
    const statusText = statusLabel?.(order.status) ?? order.status;
    const haystack = normalizeAdminSearchText(
      [
        order.order_number,
        order.barcode,
        order.customer,
        order.status,
        statusText,
        String(order.total),
        order.created_at,
      ]
        .filter(Boolean)
        .join(" ")
    );
    return haystack.includes(q);
  });
}
