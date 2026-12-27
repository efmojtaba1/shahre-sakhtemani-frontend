"use client";

type Translate = (key: string) => string;

/** برچسب فیلتر وضعیت سفارش/مرسوله — یکسان در موبایل و دسکتاپ */
export function renderAdminOrderStatusFilterChipLabel(
  filter: string,
  t: Translate,
  /** فرم سفارش یا مرسوله — «در انتظار» در هر کدام معنی دیگری دارد */
  kind: "order" | "shipment" = "order"
): string {
  if (filter === "all") return t("admin.usersFilterAll");
  if (filter === "pending") {
    return kind === "shipment" ? t("status.pendingPreparation") : t("status.pendingPayment");
  }
  if (filter === "shipped") return t("admin.shipmentStatusShipped");
  if (filter === "delivered") return t("status.delivered");
  return t(`status.${filter}`);
}
