"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  normalizeAdminUser,
  ACCOUNT_STATUS_TO_API,
  type AdminUserAccountStatus,
} from "@/lib/admin-user-status";
import {
  MOCK_ADMIN_USERS,
  type MockAdminUser,
} from "@/data/mock-panel-data";

async function fetchAdminUser(id: string): Promise<MockAdminUser | null> {
  try {
    const data = await queryFetch<{ data: MockAdminUser }>(
      `/backend/admin/users/${id}`
    );
    return data.data ? normalizeAdminUser(data.data) : null;
  } catch {
    const user = MOCK_ADMIN_USERS.find((u) => u.id === Number(id));
    return user ? normalizeAdminUser(user) : null;
  }
}

export function useAdminUser(id: number | null) {
  return useQuery({
    queryKey: queryKeys.admin.user(id ?? ""),
    queryFn: () => fetchAdminUser(String(id)),
    enabled: id != null,
  });
}

export type CreateAdminUserBody = {
  name: string;
  /** ایمیل/رمز اختیاری — مشتریِ فروش حضوری ممکن است حساب کامل نداشته باشد */
  email?: string | null;
  password?: string;
  password_confirmation?: string;
  national_code?: string | null;
  mobile?: string;
  role?: "customer" | "supplier";
  province?: string;
  city?: string;
  street_address?: string;
  postal_code?: string;
  shop_name?: string;
};

/** کاربر ایجادشده — UserResource بک‌اند phone می‌فرستد (نه mobile) */
export type CreatedAdminUser = MockAdminUser & { phone?: string };

export function useCreateAdminUser() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (body: CreateAdminUserBody) => {
      const data = await queryFetch<{ data: MockAdminUser }>("/backend/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return normalizeAdminUser(data.data) as CreatedAdminUser;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.users() });
    },
  });
}

export function useUpdateAdminUser() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      body,
    }: {
      userId: number;
      body: CreateAdminUserBody;
    }) => {
      const data = await queryFetch<{ data: MockAdminUser }>(
        `/backend/admin/users/${userId}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      return normalizeAdminUser(data.data) as CreatedAdminUser;
    },
    onSuccess: (user) => {
      qc.setQueryData(queryKeys.admin.user(user.id), user);
      qc.setQueryData<MockAdminUser[]>(queryKeys.admin.users(), (prev) =>
        prev?.map((item) => (item.id === user.id ? user : item))
      );
      qc.invalidateQueries({ queryKey: queryKeys.admin.users() });
      qc.invalidateQueries({ queryKey: ["admin", "pos", "customers"] });
    },
  });
}

export function useUpdateAdminUserStatus() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      status,
    }: {
      userId: number;
      status: AdminUserAccountStatus;
    }) => {
      // بک‌اند مسیر change-status است و عدد می‌پذیرد (0/1/2)
      const data = await queryFetch<{ data: MockAdminUser }>(
        `/backend/admin/users/${userId}/change-status`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: ACCOUNT_STATUS_TO_API[status] }),
        }
      );
      return normalizeAdminUser(data.data);
    },
    onSuccess: (user) => {
      qc.setQueryData(queryKeys.admin.user(user.id), user);
      qc.setQueryData<MockAdminUser[]>(queryKeys.admin.users(), (prev) =>
        prev?.map((u) => (u.id === user.id ? user : u))
      );
      qc.invalidateQueries({ queryKey: queryKeys.admin.users() });
    },
  });
}
