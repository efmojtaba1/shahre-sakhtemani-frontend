"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";

/** یک محصول/تنوع انتخاب شده از کاتالوگ در فرم های فروشگاه */
export interface AdminCatalogItem {
  product_id: number;
  variation_id: number | null;
  name: string | null;
  variation_label: string | null;
}

/** درخواست صادرات (فرم /export فروشگاه) */
export interface AdminExportRequest {
  id: number;
  sale_type: string | null;
  product: string | null;
  tonnage: string | null;
  country: string | null;
  customs_port: string | null;
  company: string | null;
  phone: string | null;
  description: string | null;
  status: string | null;
  admin_note: string | null;
  /** محصولات/تنوع های انتخاب شده از کاتالوگ سایت */
  items?: AdminCatalogItem[] | null;
  created_at: string | null;
}

/** استعلام قیمت (فرم /inquiry فروشگاه) */
export interface AdminInquiry {
  id: number;
  sale_type: string | null;
  product: string | null;
  spec: string | null;
  qty: number | null;
  unit: string | null;
  name: string | null;
  phone: string | null;
  status: string | null;
  admin_note: string | null;
  /** محصول/تنوع انتخاب‌شده از کاتالوگ در فرم استعلام (اگر کالا در سایت بوده) */
  product_id: number | null;
  variation_id: number | null;
  created_at: string | null;
}

const EXPORT_REQUESTS_KEY = ["admin", "exportRequests"] as const;
const INQUIRIES_KEY = ["admin-inquiries"] as const;

/** پاسخ لیست لاراول یا مستقیم آرایه یا پیجینیت */
function rowsOf<T>(res: unknown): T[] {
  const data = (res as { data?: unknown })?.data;
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const inner = (data as { data?: unknown }).data;
    if (Array.isArray(inner)) return inner as T[];
  }
  if (Array.isArray(res)) return res as T[];
  return [];
}

export function useAdminExportRequests() {
  return useQuery({
    queryKey: EXPORT_REQUESTS_KEY,
    queryFn: async () =>
      rowsOf<AdminExportRequest>(
        await queryFetch("/backend/admin/export-requests?per_page=500")
      ),
  });
}

export function useUpdateAdminExportRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      admin_note,
    }: {
      id: number;
      status: string;
      admin_note?: string;
    }) =>
      queryFetch(`/backend/admin/export-requests/${id}`, {
        method: "POST",
        body: JSON.stringify({ status, admin_note }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: EXPORT_REQUESTS_KEY });
    },
  });
}

export function useUpdateAdminInquiry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      admin_note,
    }: {
      id: number;
      status: string;
      admin_note?: string;
    }) =>
      queryFetch(`/backend/admin/shop-inquiries/${id}`, {
        method: "POST",
        body: JSON.stringify({ status, admin_note }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: INQUIRIES_KEY });
    },
  });
}
