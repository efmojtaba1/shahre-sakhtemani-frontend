"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";

/**
 * طرف حساب: کسی که با او معامله می‌کنیم (تامین‌کننده، کارگاه، مشتری نسیه).
 * برخلاف تامین‌کننده، حساب کاربری یا پنل فروش لازم ندارد.
 */
export type AdminParty = {
  id: number;
  user_id?: number | null;
  name: string;
  national_id?: string | null;
  economic_code?: string | null;
  mobile?: string | null;
  business_phone?: string | null;
  address?: string | null;
  postal_code?: string | null;
  email?: string | null;
  city_id?: number | null;
  city?: string | null;
  province?: string | null;
  bank_details?: {
    bank_name?: string | null;
    bank_account_name?: string | null;
    card_number?: string | null;
    iban?: string | null;
  };
  is_active?: boolean;
  /** پروفایل تامین‌کننده‌ای که به این طرف حساب وصل است */
  supplier_id?: number | null;
  /** نام فروشگاه همان تامین‌کننده (اگر پروفایل داشته باشد) */
  shop_name?: string | null;
  created_at?: string | null;
};

export type PartyInput = {
  name: string;
  /** نام فروشگاه روی پروفایل تامین‌کننده متصل به این طرف حساب ذخیره می‌شود */
  shop_name?: string;
  mobile?: string;
  national_id?: string;
  economic_code?: string;
  business_phone?: string;
  address?: string;
  postal_code?: string;
  email?: string;
  city_id?: number;
  bank_name?: string;
  bank_account_name?: string;
  bank_card_number?: string;
  bank_iban?: string;
  notes?: string;
  is_active?: boolean;
};

type PartyApiResponse = { data: AdminParty };
type PartyListResponse = { data: AdminParty[] };

export function useAdminParties() {
  return useQuery({
    queryKey: queryKeys.admin.parties(),
    queryFn: async () => {
      const res = await queryFetch<PartyListResponse>("/backend/admin/parties");
      return res.data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

export function useAdminParty(id: number | null) {
  return useQuery({
    queryKey: queryKeys.admin.party(id ?? ""),
    enabled: id !== null,
    queryFn: async () => {
      const res = await queryFetch<PartyApiResponse>(`/backend/admin/parties/${id}`);
      return res.data;
    },
  });
}

export function useCreateParty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: PartyInput) => {
      const res = await queryFetch<PartyApiResponse>("/backend/admin/parties", {
        method: "POST",
        body: JSON.stringify(payload),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.parties() });
    },
  });
}

export function useUpdateParty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: PartyInput & { id: number }) => {
      const res = await queryFetch<PartyApiResponse>(`/backend/admin/parties/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      });
      return res.data;
    },
    onSuccess: (party) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.parties() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.party(party.id) });
    },
  });
}

/** مانده حساب خرید طرف حساب: جمع فاکتورها منهای پرداخت‌ها */
export function usePartyPurchaseBalance(partyId: string) {
  return useQuery({
    queryKey: ["admin", "party", partyId, "purchase-balance"],
    enabled: !!partyId,
    queryFn: async () => {
      const res = await queryFetch<{
        data: { invoices: number; total_purchased: number; total_paid: number; balance: number };
      }>(`/backend/admin/parties/${partyId}/purchase-balance`);
      return res.data;
    },
  });
}
