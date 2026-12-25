/**
 * برچسب و رنگ وضعیت مرجوعی/تعویض — منبع مشترک فهرست مرجوعی های سفارش و
 * صف سراسری، تا وضعیت ها یکدست نمایش داده شوند.
 */
export const REFUND_STATUS_LABELS: Record<string, string> = {
  requested: "در انتظار بررسی",
  processed: "تایید و استرداد شد",
  rejected: "رد شد",
};

export function refundStatusLabel(status: string): string {
  return REFUND_STATUS_LABELS[status] ?? status;
}

/** رنگ متن وضعیت، هم راستا با رنگ های وضعیت در پنل ادمین */
export function refundStatusToneClass(status: string): string {
  if (status === "requested") return "text-amber-500";
  if (status === "rejected") return "text-red-500";
  return "text-emerald-600";
}
