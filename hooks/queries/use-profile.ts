"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";

export interface UserProfile {
  name: string;
  last_name?: string;
  national_id?: string;
  email: string | null;
  mobile: string | null;
  province?: string;
  city?: string;
  street_address?: string;
  postal_code?: string;
}

async function fetchProfile(): Promise<UserProfile> {
  const data = await queryFetch<{ data?: UserProfile; user?: UserProfile }>(
    "/api/user/profile"
  );
  const profile = data.data ?? data.user;
  if (!profile) throw new Error("PROFILE_NOT_FOUND");
  return profile;
}

export function useProfile() {
  return useQuery({
    queryKey: queryKeys.user.profile(),
    queryFn: fetchProfile,
    staleTime: 60 * 1000,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Partial<UserProfile>) => {
      const res = await queryFetch<{ data?: UserProfile; message?: string }>(
        "/api/user/profile",
        {
          method: "PATCH",
          body: JSON.stringify(body),
        }
      );
      if (!res.data) {
        throw new Error(res.message ?? "PROFILE_UPDATE_FAILED");
      }
      return res.data;
    },
    onSuccess: (data) => {
      qc.setQueryData<UserProfile>(queryKeys.user.profile(), (prev) => {
        if (!prev) return data;
        return {
          ...prev,
          ...data,
          name: data.name?.trim() ? data.name : prev.name,
          last_name: data.last_name?.trim() ? data.last_name : prev.last_name,
          national_id: data.national_id?.trim()
            ? data.national_id
            : prev.national_id,
          email: data.email?.trim() ? data.email : prev.email,
          mobile: data.mobile?.trim() ? data.mobile : prev.mobile,
          province: data.province?.trim() ? data.province : prev.province,
          city: data.city?.trim() ? data.city : prev.city,
          street_address: data.street_address?.trim()
            ? data.street_address
            : prev.street_address,
          postal_code: data.postal_code?.trim()
            ? data.postal_code
            : prev.postal_code,
        };
      });
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}

export function useRequestContactOtp() {
  return useMutation({
    mutationFn: async (body: {
      type: "email" | "mobile";
      value: string;
    }) => {
      const res = await queryFetch<{
        success?: boolean;
        message?: string;
      }>("/api/user/profile/request-otp", {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (res.success === false) {
        throw new Error(res.message ?? "OTP_REQUEST_FAILED");
      }
      return res;
    },
  });
}

export function useVerifyContactOtp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      type: "email" | "mobile";
      value: string;
      code: string;
    }) => {
      const res = await queryFetch<{ data: UserProfile }>(
        "/api/user/profile/verify-otp",
        {
          method: "POST",
          body: JSON.stringify(body),
        }
      );
      return res.data;
    },
    onSuccess: (data) => {
      if (data) {
        qc.setQueryData(queryKeys.user.profile(), data);
      } else {
        qc.invalidateQueries({ queryKey: queryKeys.user.profile() });
      }
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}
