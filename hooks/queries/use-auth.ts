"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import type { AuthUser } from "@/types/auth";

interface MeResponse {
  user?: AuthUser;
  data?: AuthUser;
}

async function fetchMe(): Promise<AuthUser | null> {
  try {
    const data = await queryFetch<MeResponse>("/api/auth/me");
    return data.user ?? data.data ?? null;
  } catch {
    return null;
  }
}

/**
 * کاربر جاری — کش ۵ دقیقه
 */
export function useAuthUser() {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: fetchMe,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * باطل‌سازی کش احراز هویت پس از login/logout
 */
export function useInvalidateAuth() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
}
