"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchUserSupplierApplications,
  submitSupplierApplication,
  type SupplierApplicationResponse,
} from "@/lib/api/supplier-application";
import type { SupplierApplicationFormData } from "@/types/supplier-application-form";
import { queryKeys } from "@/lib/query/keys";

export function useUserSupplierApplications() {
  return useQuery({
    queryKey: queryKeys.user.supplierApplications(),
    queryFn: fetchUserSupplierApplications,
    staleTime: 30 * 1000,
  });
}

export function useSubmitSupplierApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: SupplierApplicationFormData) =>
      submitSupplierApplication(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.user.supplierApplications() });
    },
  });
}

export type { SupplierApplicationResponse };
