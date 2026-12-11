"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { MockPermission, MockRole } from "@/data/mock-panel-data";

export function useAdminRoles() {
  return useQuery({
    queryKey: queryKeys.admin.roles(),
    queryFn: async () => {
      try {
        const res = await queryFetch<{ data: MockRole[] }>("/backend/admin/roles");
        // API دسترسی‌ها را به‌صورت آرایه‌ای از آبجکت‌ها می‌فرستد؛
        // پنل به permissionIds (آرایه id) و permissions (تعداد) نیاز دارد.
        return (res.data ?? []).map((r) => normalizeRole(r));
      } catch {
        return [];
      }
    },
    staleTime: 30 * 1000,
  });
}

/** تبدیل خروجی API به ساختاری که پنل انتظار دارد */
function normalizeRole(role: MockRole): MockRole {
  const perms = role.permissions;
  if (Array.isArray(role.permissionIds) && role.permissionIds.length) {
    return role;
  }
  if (Array.isArray(perms)) {
    const ids = perms
      .map((p) => (typeof p === "number" ? p : p.id))
      .filter((id): id is number => typeof id === "number");
    return { ...role, permissionIds: ids, permissions: ids.length };
  }
  if (typeof perms === "number") {
    return { ...role, permissionIds: role.permissionIds ?? [] };
  }
  return { ...role, permissionIds: role.permissionIds ?? [], permissions: 0 };
}

export function useAdminPermissionsList() {
  return useQuery({
    queryKey: queryKeys.admin.permissions(),
    queryFn: async () => {
      try {
        const res = await queryFetch<{ data: MockPermission[] }>(
          "/backend/admin/permissions"
        );
        return res.data ?? [];
      } catch {
        return [];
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
      payload,
    }: {
      id: number;
      payload: {
        label?: string;
        name?: string;
        permissionIds?: number[];
      };
    }) =>
      queryFetch<{ data: MockRole }>(`/backend/admin/roles/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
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

export function useUpdateAdminPermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { label: string; name: string; description?: string };
    }) =>
      queryFetch<{ data: MockPermission }>(`/backend/admin/permissions/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.permissions() });
    },
  });
}

export function useDeleteAdminPermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/permissions/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.permissions() });
    },
  });
}

export function useCreateAdminPermission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { label: string; name: string; description?: string }) =>
      queryFetch<{ data: MockPermission }>("/backend/admin/permissions", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.permissions() });
    },
  });
}
