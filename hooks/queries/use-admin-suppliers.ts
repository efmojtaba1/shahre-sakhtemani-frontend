"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  MOCK_SUPPLIER_APPLICATIONS,
  type MockSupplierApplication,
} from "@/data/mock-panel-data";

async function fetchSuppliers(): Promise<MockSupplierApplication[]> {
  try {
    const data = await queryFetch<{ data: MockSupplierApplication[] }>(
      "/backend/admin/suppliers"
    );
    const rows = data.data ?? [];
    // لیست خالیِ واقعی نباید با داده نمونه پر شود؛ وگرنه ادمین ردیف‌های جعلی
    // می‌بیند و فکر می‌کند تامین‌کننده‌ها ثبت شده‌اند.
    return rows;
  } catch {
    return MOCK_SUPPLIER_APPLICATIONS;
  }
}

async function fetchSupplier(id: string): Promise<MockSupplierApplication | null> {
  try {
    const data = await queryFetch<{ data: MockSupplierApplication }>(
      `/backend/admin/suppliers/${id}`
    );
    return data.data ?? null;
  } catch {
    return MOCK_SUPPLIER_APPLICATIONS.find((a) => a.id === Number(id)) ?? null;
  }
}

export function useAdminSuppliers() {
  return useQuery({
    queryKey: queryKeys.admin.suppliers(),
    queryFn: fetchSuppliers,
    staleTime: 60 * 1000,
  });
}

export function useAdminSupplier(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.supplier(id),
    queryFn: () => fetchSupplier(id),
    enabled: !!id,
  });
}

function patchSupplierInCache(
  qc: ReturnType<typeof useQueryClient>,
  id: number,
  patch: Partial<MockSupplierApplication>
) {
  qc.setQueryData<MockSupplierApplication[]>(
    queryKeys.admin.suppliers(),
    (old) => old?.map((a) => (a.id === id ? { ...a, ...patch } : a))
  );
  qc.setQueryData<MockSupplierApplication | null>(
    queryKeys.admin.supplier(String(id)),
    (old) => (old ? { ...old, ...patch } : old)
  );
}

function patchSupplierStatus(
  qc: ReturnType<typeof useQueryClient>,
  id: number,
  status: "approved" | "rejected"
) {
  const patch: Partial<MockSupplierApplication> = { status };
  if (status === "approved") {
    patch.account_active = true;
  }
  patchSupplierInCache(qc, id, patch);
}

export type CreateAdminSupplierBody = {
  full_name: string;
  national_id: string;
  shop_name: string;
  mobile: string;
  email: string;
  cooperation_role_id: number;
  cooperation_role_label: string;
  province?: string;
  city?: string;
  /** شناسهٔ شهر انبار — بک‌اند بدون آن هزینهٔ ارسال را نمی‌تواند حساب کند */
  city_id?: number;
  postal_code?: string;
  address?: string;
  documents?: { label: string; url: string }[];
};

export function useCreateAdminSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateAdminSupplierBody) => {
      const data = await queryFetch<{ data: MockSupplierApplication }>(
        "/backend/admin/suppliers",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      return data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
    },
  });
}

export function useApproveSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/suppliers/${id}/approve`, { method: "POST" }),
    onSuccess: (_data, id) => {
      patchSupplierStatus(qc, id, "approved");
      void qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
    },
  });
}

export function useRejectSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/suppliers/${id}/reject`, { method: "POST" }),
    onSuccess: (_data, id) => {
      patchSupplierStatus(qc, id, "rejected");
      void qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
    },
  });
}

export function useUpdateSupplierAccountActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      active,
    }: {
      id: number;
      active: boolean;
    }) => {
      const data = await queryFetch<{ data: MockSupplierApplication }>(
        `/backend/admin/suppliers/${id}/account-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
        }
      );
      return data.data;
    },
    onSuccess: (app) => {
      if (!app) return;
      patchSupplierInCache(qc, app.id, {
        account_active: app.account_active,
      });
    },
  });
}
