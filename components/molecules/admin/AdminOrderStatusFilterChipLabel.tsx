"use client";

type Translate = (key: string) => string;

/** برچسب فیلتر وضعیت سفارش/مرسوله — یکسان در موبایل و دسکتاپ */
export function renderAdminOrderStatusFilterChipLabel(
  filter: string,
  t: Translate
): string {
  if (filter === "all") return t("admin.usersFilterAll");
  if (filter === "shipped") return t("admin.shipmentStatusShipped");
  if (filter === "delivered") return t("status.delivered");
  return t(`status.${filter}`);
}
