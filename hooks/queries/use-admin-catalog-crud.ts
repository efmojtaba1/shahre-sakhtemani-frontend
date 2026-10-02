"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CatalogReadiness,
  MockAttribute,
  MockAttributeValueRow,
  MockBrand,
  MockShippingRule,
  MockTag,
} from "@/data/mock-panel-data";
import { patchCategoryInTree } from "@/lib/admin-category-tree";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import { queryKeys } from "@/lib/query/keys";
import type { Category } from "@/types/models";

function adminWrite<T>(path: string, init: RequestInit) {
  return queryFetch<T>(path, { ...init, timeoutMs: ADMIN_WRITE_TIMEOUT_MS });
}

export function useCatalogReadiness() {
  return useQuery({
    queryKey: ["admin", "catalog", "readiness"] as const,
    queryFn: () =>
      queryFetch<{ data: CatalogReadiness }>("/backend/admin/catalog/readiness").then(
        (r) => r.data
      ),
    staleTime: 30_000,
  });
}

export function useAdminShippingRules() {
  return useQuery({
    queryKey: ["admin", "shippingRules"] as const,
    queryFn: () =>
      queryFetch<{ data: MockShippingRule[] }>("/backend/admin/shipping-rules").then(
        (r) => r.data ?? []
      ),
    staleTime: 30_000,
  });
}

export function useAdminPackagingTypes() {
  return useQuery({
    queryKey: ["admin", "packagingTypes"] as const,
    queryFn: () =>
      queryFetch<{ data: MockPackagingType[] }>( "/backend/admin/packaging-types").then(
        (r) => r.data ?? []
      ),
    staleTime: 30_000,
  });
}

function invalidateCatalog(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.admin.brands() });
  qc.invalidateQueries({ queryKey: queryKeys.admin.tags() });
  qc.invalidateQueries({ queryKey: queryKeys.admin.attributes() });
  qc.invalidateQueries({ queryKey: queryKeys.admin.categories() });
  // کانفیگ کاتالوگ هر دسته به.pivot وابسته است — هنگام تغییر ویژگی‌های
  // تنوع‌ساز/ثابت باید invalidate شود تا فرم محصول بدون رفرش دادهٔ تازه بگیرد
  qc.invalidateQueries({ queryKey: ["admin", "categoryCatalog"] });
  qc.invalidateQueries({ queryKey: ["admin", "shippingRules"] });
  qc.invalidateQueries({ queryKey: ["admin", "catalog", "readiness"] });
}

export function useCreateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; slug?: string; is_active?: boolean }) =>
      adminWrite("/backend/admin/brands", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      invalidateCatalog(qc);
    },
  });
}

export function useUpdateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      name?: string;
      slug?: string;
      is_active?: boolean;
    }) =>
      adminWrite(`/backend/admin/brands/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useDeleteBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      adminWrite(`/backend/admin/brands/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; slug?: string }) =>
      adminWrite("/backend/admin/tags", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useUpdateTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      name?: string;
      slug?: string;
    }) =>
      adminWrite(`/backend/admin/tags/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useDeleteTag() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      adminWrite(`/backend/admin/tags/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useCreateAttribute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      name: string;
      slug?: string;
      affects_price?: boolean;
      is_filterable?: boolean;
    }) =>
      adminWrite<{ data: MockAttribute }>("/backend/admin/attributes", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useUpdateAttribute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      name?: string;
      slug?: string;
      affects_price?: boolean;
      is_filterable?: boolean;
    }) =>
      adminWrite(`/backend/admin/attributes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useDeleteAttribute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      adminWrite(`/backend/admin/attributes/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useAdminAttributeValuesCrud(attributeId: string) {
  const qc = useQueryClient();
  const key = ["admin", "attributeValues", attributeId] as const;

  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      queryFetch<{ data: MockAttributeValueRow[] }>(
        `/backend/admin/attributes/${attributeId}/values`
      ).then((r) => r.data ?? []),
    enabled: !!attributeId,
  });

  const create = useMutation({
    mutationFn: (body: {
      value: string;
      label?: string;
      price_delta?: number;
      sort_order?: number;
    }) =>
      adminWrite(`/backend/admin/attributes/${attributeId}/values`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      invalidateCatalog(qc);
    },
  });

  const update = useMutation({
    mutationFn: ({
      valueId,
      ...body
    }: {
      valueId: number;
      value?: string;
      label?: string;
      price_delta?: number;
      sort_order?: number;
    }) =>
      adminWrite(`/backend/admin/attributes/${attributeId}/values/${valueId}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      invalidateCatalog(qc);
    },
  });

  const remove = useMutation({
    mutationFn: (valueId: number) =>
      adminWrite(`/backend/admin/attributes/${attributeId}/values/${valueId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      invalidateCatalog(qc);
    },
  });

  return { ...query, create, update, remove };
}

export type CategoryCatalogConfigDto = {
  category_id: number;
  attribute_ids: number[];
  filterable_attribute_ids: number[];
  variant_attribute_ids: number[];
  fixed_attributes: MockAttribute[];
  variant_attributes: MockAttribute[];
  values: Record<number, MockAttributeValueRow[]>;
};

export function useCategoryCatalogConfig(categoryId: number | null) {
  return useQuery({
    queryKey: ["admin", "categoryCatalog", categoryId] as const,
    queryFn: () =>
      queryFetch<{ data: CategoryCatalogConfigDto }>(
        `/backend/admin/categories/${categoryId}/catalog-config`
      ).then((r) => r.data),
    enabled: categoryId != null && categoryId > 0,
    staleTime: 60_000,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      name: string;
      slug?: string;
      parent_id?: number | null;
      attribute_ids?: number[];
      filterable_attribute_ids?: number[];
      variant_attribute_ids?: number[];
      fixed_attribute_ids?: number[];
    }) =>
      adminWrite<{ success: boolean; data: Category }>("/backend/admin/categories", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      name?: string;
      parent_id?: number | null;
      attribute_ids?: number[];
      filterable_attribute_ids?: number[];
      variant_attribute_ids?: number[];
      fixed_attribute_ids?: number[];
    }) =>
      adminWrite<{ success: boolean; data: Category }>(
        `/backend/admin/categories/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify(body),
        }
      ),
    onSuccess: (res) => {
      const updated = res.data;
      if (updated) {
        qc.setQueryData<Category[]>(queryKeys.admin.categories(), (prev) => {
          if (!prev?.length) return prev;
          return patchCategoryInTree(prev, updated);
        });
      }
      invalidateCatalog(qc);
    },
  });
}

export function useCreateShippingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Omit<MockShippingRule, "id">) =>
      adminWrite("/backend/admin/shipping-rules", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useUpdateShippingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: { id: number } & Partial<Omit<MockShippingRule, "id">>) =>
      adminWrite(`/backend/admin/shipping-rules/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => invalidateCatalog(qc),
  });
}

export function useCreatePackagingType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; is_active?: boolean }) =>
      adminWrite("/backend/admin/packaging-types", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "packagingTypes"] });
    },
  });
}

export function useDeleteShippingRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      adminWrite(`/backend/admin/shipping-rules/${id}`, { method: "DELETE" }),
    onSuccess: () => invalidateCatalog(qc),
  });
}
