"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch, withAuthHeader } from "@/lib/query/fetcher";
import { splitDiscountCodeDateTime } from "@/lib/discount-code-datetime";
import type {
  DiscountCodeTypeDto,
  MockDiscountCode,
} from "@/data/mock-panel-data";

/** بک‌اند CITY فیلدهای متفاوتی از کافیشاپ برمی‌گرداند؛ اینجا نرمال می‌شوند. */
interface ApiDiscountCode {
  id: number;
  code: string;
  type: string;
  value: number;
  min_order_amount?: number;
  min_purchase_amount?: number;
  max_discount_amount?: number | null;
  starts_at?: string;
  ends_at?: string;
  start_date?: string;
  end_date?: string;
  is_active?: boolean;
  usage_count?: number;
  usage_limit?: number | null;
}

function normalizeDiscountCode(raw: ApiDiscountCode): MockDiscountCode {
  const type: DiscountCodeTypeDto =
    raw.type === "percentage" || raw.type === "percent" ? "percent" : "fixed";
  return {
    id: raw.id,
    code: raw.code,
    type,
    value: Number(raw.value ?? 0),
    min_order_amount: Number(
      raw.min_order_amount ?? raw.min_purchase_amount ?? 0
    ),
    max_discount_amount: raw.max_discount_amount ?? null,
    starts_at: raw.starts_at ?? raw.start_date ?? "",
    ends_at: raw.ends_at ?? raw.end_date ?? "",
    is_active: raw.is_active ?? true,
    usage_count: raw.usage_count ?? 0,
  };
}

export function useAdminDiscountCodes() {
  return useQuery({
    queryKey: queryKeys.admin.discountCodes(),
    queryFn: async () => {
      const res = await queryFetch<Record<string, unknown>>(
        "/backend/admin/discount-codes"
      );
      const payload = res?.data;
      const arr: ApiDiscountCode[] = Array.isArray(payload)
        ? (payload as ApiDiscountCode[])
        : Array.isArray((payload as { data?: unknown })?.data)
        ? ((payload as { data: ApiDiscountCode[] }).data)
        : [];
      return arr.map(normalizeDiscountCode);
    },
    staleTime: 30_000,
  });
}

export function useCreateDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      code: string;
      type: DiscountCodeTypeDto;
      value: number;
      min_order_amount: number;
      max_discount_amount: number | null;
      starts_at: string;
      ends_at: string;
      is_active?: boolean;
    }) => {
      const res = await fetch("/backend/admin/discount-codes", {
        method: "POST",
        headers: withAuthHeader(),
        body: JSON.stringify({
          code: body.code,
          type: body.type === "percent" ? "percentage" : "fixed",
          value: body.value,
          min_purchase_amount: body.min_order_amount,
          start_date: splitDiscountCodeDateTime(body.starts_at).date,
          end_date: splitDiscountCodeDateTime(body.ends_at).date,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: MockDiscountCode;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "server_error");
      }
      return data.data as MockDiscountCode;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.discountCodes() });
    },
  });
}

export function useUpdateDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: number;
      code?: string;
      type?: DiscountCodeTypeDto;
      value?: number;
      min_order_amount?: number;
      max_discount_amount?: number | null;
      starts_at?: string;
      ends_at?: string;
      is_active?: boolean;
    }) => {
      const res = await fetch(`/backend/admin/discount-codes/${id}`, {
        method: "PUT",
        headers: withAuthHeader(),
        body: JSON.stringify({
          ...(body.code != null ? { code: body.code } : {}),
          ...(body.type != null
            ? { type: body.type === "percent" ? "percentage" : "fixed" }
            : {}),
          ...(body.value != null ? { value: body.value } : {}),
          ...(body.min_order_amount != null
            ? { min_purchase_amount: body.min_order_amount }
            : {}),
          ...(body.starts_at != null
            ? { start_date: splitDiscountCodeDateTime(body.starts_at).date }
            : {}),
          ...(body.ends_at != null
            ? { end_date: splitDiscountCodeDateTime(body.ends_at).date }
            : {}),
          ...(body.is_active != null ? { is_active: body.is_active } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        data?: MockDiscountCode;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "server_error");
      }
      return data.data as MockDiscountCode;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.discountCodes() });
    },
  });
}

export function useDeleteDiscountCode() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/discount-codes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.discountCodes() });
    },
  });
}
