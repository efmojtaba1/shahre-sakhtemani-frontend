import type { MockShipment } from "@/data/mock-panel-data";
import { normalizeAdminSearchText } from "@/lib/admin-user-search";
import type { ShipmentStatus } from "@/types/models";

export type AdminShipmentStatusFilter = "all" | ShipmentStatus;

/** همهٔ وضعیت‌های واقعی مرسوله — هم‌ارز با App\Enums\ShipmentStatus */
export const ADMIN_SHIPMENT_STATUS_FILTERS: AdminShipmentStatusFilter[] = [
  "all",
  "pending",
  "preparing",
  "packed",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "failed_delivery",
  "returned",
  "lost",
  "canceled",
];

export function filterAdminShipmentsByStatus(
  shipments: MockShipment[],
  status: AdminShipmentStatusFilter
): MockShipment[] {
  if (status === "all") return shipments;
  return shipments.filter((row) => row.status === status);
}

export function filterAdminShipments(
  shipments: MockShipment[],
  query: string,
  statusLabel?: (status: string) => string
): MockShipment[] {
  const q = normalizeAdminSearchText(query);
  if (!q) return shipments;

  return shipments.filter((row) => {
    const statusText = statusLabel?.(row.status) ?? row.status;
    const haystack = normalizeAdminSearchText(
      [
        row.order_number,
        row.barcode,
        row.customer,
        row.supplier,
        row.tracking,
        row.province,
        row.city,
        row.status,
        statusText,
      ]
        .filter(Boolean)
      .join(" ")
    );
    return haystack.includes(q);
  });
}
