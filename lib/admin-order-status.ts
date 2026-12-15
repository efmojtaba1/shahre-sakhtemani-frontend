import {
  ADMIN_ACTION_DANGER,
  ADMIN_ACTION_NEUTRAL,
  ADMIN_ACTION_SUCCESS,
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
  if (next === "canceled") {
    return current === "pending" || current === "processing";
  }
  if (next === "shipped") {
    return current === "processing";
  }
  if (next === "delivered") {
    return current === "shipped";
  }
  if (next === "completed") {
    return current === "delivered";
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
      return ["canceled"];
    case "processing":
      return ["shipped", "canceled"];
    case "shipped":
      // مسیر عادی خودکار است (تحویل همهٔ مرسوله‌ها)؛ این دکمه فقط برای
      // بستن دستی سفارش گیرافتاده است
      return ["delivered"];
    case "delivered":
      // پایان قطعی سفارش (تایمر امانی هم خودکار انجامش می‌دهد)
      return ["completed"];
    default:
      return [];
  }
}

export function adminOrderStatusActionLabel(
  targetStatus: OrderStatus,
  t: (key: string) => string
): string {
  switch (targetStatus) {
    case "canceled":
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
    case "canceled":
      return ADMIN_ACTION_DANGER;
    case "delivered":
    case "completed":
      return ADMIN_ACTION_SUCCESS;
    default:
      return ADMIN_ACTION_NEUTRAL;
  }
}

/** پیغام توست موفقیت پس از اعمال وضعیت — به‌جای پیام عمومی «وضعیت ذخیره شد» */
export function adminOrderStatusSuccessMessage(
  targetStatus: OrderStatus,
  t: (key: string) => string
): string {
  switch (targetStatus) {
    case "canceled":
      return t("admin.orderCanceledToast");
    case "shipped":
      return t("admin.orderShippedToast");
    default:
      return t("admin.statusSaved");
  }
}
