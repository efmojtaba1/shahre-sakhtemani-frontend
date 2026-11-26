"use client";

import { useQuery } from "@tanstack/react-query";
import { api, getToken } from "@/lib/api/client";

/**
 * پروفایل کاربر جاری در پنل ادمین.
 *
 * همان کلید کشِ `AdminAccessGuard` است تا درخواست تکراری به بک‌اند نرود:
 * گارد پنل قبلاً این پاسخ را گرفته و ۱۰ دقیقه نگه داشته است.
 */
export interface CurrentAdminProfile {
  id?: number;
  first_name?: string;
  last_name?: string;
  is_admin?: boolean;
  roles?: Array<string | { name?: string; slug?: string }>;
}

function roleNamesOf(profile: CurrentAdminProfile | undefined): string[] {
  const roles = profile?.roles;
  if (!Array.isArray(roles)) return [];
  return roles
    .map((role) => {
      if (typeof role === "string") return role;
      return role?.name ?? role?.slug ?? "";
    })
    .map((name) => name.trim().toLowerCase().replace(/[\s-]+/g, "_"))
    .filter(Boolean);
}

export function useCurrentAdmin() {
  const query = useQuery<CurrentAdminProfile>({
    queryKey: ["admin-guard-me"],
    queryFn: async () => {
      const response = await api.get("/user/profile");
      const payload = response.data as {
        data?: CurrentAdminProfile;
      } & CurrentAdminProfile;
      return (payload.data ?? payload) as CurrentAdminProfile;
    },
    enabled: typeof window !== "undefined" && Boolean(getToken()),
    staleTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const names = roleNamesOf(query.data);

  return {
    profile: query.data ?? null,
    userId: query.data?.id ?? null,
    roleNames: names,
    isSuperAdmin: names.includes("super_admin"),
    isLoading: query.isLoading,
  };
}
