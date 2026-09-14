"use client";

import { useQuery } from "@tanstack/react-query";
import { queryFetch } from "@/lib/query/fetcher";

export function useAdminAttributeValues(attributeId: string) {
  return useQuery({
    queryKey: ["admin", "attributeValues", attributeId] as const,
    queryFn: () =>
      queryFetch<{
        data: { id: number; value: string; label?: string }[];
      }>(`/backend/admin/attributes/${attributeId}/values`).then((r) =>
        (r.data ?? []).map((row) => ({
          id: row.id,
          value: row.value,
          label: row.label ?? row.value,
        }))
      ),
    enabled: !!attributeId,
  });
}
