"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  MOCK_PERMISSIONS,
  MOCK_ROLES,
  type MockPermission,
  type MockRole,
} from "@/data/mock-panel-data";

export function useAdminRoles() {
  return useQuery({
    queryKey: queryKeys.admin.roles(),
    queryFn: async () => {
      try {
        const res = await queryFetch<{ data: MockRole[] }>("/backend/admin/roles");
        return res.data?.length ? res.data : MOCK_ROLES;
      } catch {
        return MOCK_ROLES;
      }
    },
    staleTime: 30 * 1000,
  });
}

export function useAdminPermissionsList() {
  return useQuery({
    queryKey: queryKeys.admin.permissions(),
    queryFn: async () => {
      try {
        const res = await queryFetch<{ data: MockPermission[] }>(
          "/backend/admin/permissions"
        );
        return res.data?.length ? res.data : MOCK_PERMISSIONS;
      } catch {
        return MOCK_PERMISSIONS;
      }
    },
    staleTime: 60 * 1000,
  });
}

export function useCreateAdminRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: {
      label: string;
      name?: string;
      permissionIds?: number[];
    }) =>
      queryFetch<{ data: MockRole }>("/backend/admin/roles", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.roles() });
    },
  });
}

export function useUpdateAdminRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: number;
      label?: string;
      name?: string;
      permissionIds?: number[];
    }) =>
      queryFetch<{ data: MockRole }>(`/backend/admin/roles/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.roles() });
    },
  });
}

export function useDeleteAdminRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/roles/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.roles() });
    },
  });
}

export function useCreateAdminPermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { label: string; name: string; guard?: string }) =>
      queryFetch<{ data: MockPermission }>("/backend/admin/permissions", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.permissions() });
    },
  });
}
