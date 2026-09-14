"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import { CURRENCY_COOKIE } from "@/lib/i18n/cookies";
import type { SiteSettingsDto } from "@/lib/server/site-settings";

export function useAdminSettings() {
  return useQuery({
    queryKey: queryKeys.admin.settings(),
    queryFn: () =>
      queryFetch<{ data: SiteSettingsDto }>("/backend/admin/settings").then(
        (r) => r.data
      ),
    staleTime: 60 * 1000,
  });
}

export function useUpdateAdminSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: Partial<SiteSettingsDto>) =>
      queryFetch<{ success: boolean; data: SiteSettingsDto }>(
        "/backend/admin/settings",
        { method: "PATCH", body: JSON.stringify(body) }
      ),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.settings() });
      qc.invalidateQueries({ queryKey: queryKeys.shop.settings() });
      const code = res?.data?.default_currency;
      if (code) {
        document.cookie = `${CURRENCY_COOKIE}=${code};path=/;max-age=31536000`;
      }
    },
  });
}
