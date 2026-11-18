/**
 * Supplier API client — typed wrappers over /supplier endpoints (مرحله ۵).
 */
import { api } from "@/lib/api/client";

export interface Paginated<T> {
  data: T[];
  meta?: { current_page: number; last_page: number; total: number };
}

export interface SupplierProduct {
  id: number;
  name?: string;
  price?: number;
  is_active?: boolean;
  status?: string;
  approval_status?: "pending" | "approved" | "rejected";
  rejection_reasons?: string[] | null;
  [k: string]: unknown;
}

export interface SupplierOrder {
  id: number;
  order_number?: string;
  status?: string;
  total?: number;
  shipment?: { id: number; status?: string } | null;
  [k: string]: unknown;
}

export interface SupplierSettlement {
  id: number;
  amount?: number;
  status?: string;
  [k: string]: unknown;
}

export const supplierApi = {
  products: {
    list: () => api.get<Paginated<SupplierProduct>>("/supplier/products"),
    create: (payload: FormData) =>
      api.post("/supplier/products", payload, { headers: { "Content-Type": "multipart/form-data" } }),
  },
  orders: {
    list: () => api.get<Paginated<SupplierOrder>>("/supplier/orders"),
    markShipped: (shipmentId: number) => api.patch(`/supplier/orders/${shipmentId}/ship`),
  },
  settlements: {
    list: () => api.get<Paginated<SupplierSettlement>>("/supplier/settlements"),
    request: (payload: { amount: number }) => api.post("/supplier/settlements/request", payload),
  },
  dashboard: () => api.get("/supplier/dashboard"),
};
