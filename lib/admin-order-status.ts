import {
  ADMIN_ACTION_DANGER,
  ADMIN_ACTION_NEUTRAL,
} from "@/lib/admin-action-button-styles";
import type { OrderStatus } from "@/types/models";

/** وضعیت‌های سیستمی — ادمین نمی‌تواند مستقیم تنظیم کند */
export const SYSTEM_MANAGED_ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "processing",
  "delivered",
];

export function isAdminAllowedOrderStatusTransition(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  if (next === "cancelled") {
    return current === "pending" || current === "processing";
  }
  if (next === "shipped") {
    return current === "processing";
  }
  return false;
}

/** اقدام‌های مجاز ادمین روی سفارش */
/** سفارش‌های در حال پردازش — آماده چاپ لیبل و ارسال */
export function orderNeedsShippingLabelAction(order: {
  status: string;
}): boolean {
  return order.status === "processing";
}

export function availableOrderStatusActions(
  current: OrderStatus
): OrderStatus[] {
  switch (current) {
    case "pending":
      return ["cancelled"];
    case "processing":
      return ["shipped", "cancelled"];
    default:
      return [];
  }
}

export function adminOrderStatusActionLabel(
  targetStatus: OrderStatus,
  t: (key: string) => string
): string {
  switch (targetStatus) {
    case "cancelled":
      return t("admin.orderActionCancel");
    case "shipped":
      return t("admin.orderActionShip");
    default:
      return t(`status.${targetStatus}`);
  }
}

export function adminOrderActionClassForTargetStatus(
  targetStatus: OrderStatus
): string {
  switch (targetStatus) {
    case "shipped":
      return ADMIN_ACTION_NEUTRAL;
    case "cancelled":
      return ADMIN_ACTION_DANGER;
    default:
      return ADMIN_ACTION_NEUTRAL;
  }
}
