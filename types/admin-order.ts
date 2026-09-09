import type { MockAdminOrder } from "@/data/mock-panel-data";

export interface AdminOrderItem {
  name: string;
  slug?: string;
  quantity: number;
  unit_price: number;
}

export interface AdminSupplierShipmentStatus {
  supplier_id: number;
  supplier_name: string;
  status: "pending" | "shipped";
  tracking_code?: string | null;
}

export interface AdminOrderDetail extends MockAdminOrder {
  items?: AdminOrderItem[];
  shipping_address?: string | null;
  shipping_province?: string | null;
  shipping_city?: string | null;
  customer_mobile?: string | null;
  recipient_name?: string | null;
  recipient_mobile?: string | null;
  tracking_code?: string | null;
  delivery_confirmation_code?: string | null;
  supplier_shipments?: AdminSupplierShipmentStatus[];
}
