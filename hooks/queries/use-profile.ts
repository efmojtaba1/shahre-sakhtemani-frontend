"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";

export interface UserProfile {
  /** نام کوچک — UserResource بک‌اند فیلد name ندارد و first_name/last_name می‌فرستد */
  first_name?: string | null;
  name?: string;
  last_name?: string | null;
  /** false = نام/نام‌خانوادگی ناقص → فرم تکمیل پروفایل */
  profile_completed?: boolean;
  permissions?: { can_edit_identity?: boolean };
  national_id?: string;
  email: string | null;
  mobile: string | null;
  province?: string;
  city?: string;
  street_address?: string;
  postal_code?: string;
  /** فیلدهای اختیاری از UserResource بک‌اند — صفحهٔ حساب کاربری نقش/موجودی را از همین جواب می‌خواند */
  phone?: string | null;
  is_admin?: boolean;
  wallet?: { balance?: number } | null;
}

async function fetchProfile(): Promise<UserProfile> {
  // مسیر استاندارد پروژه: /backend/* → مستقیم به api.shahrsakhtemani.ir/api/*
  // (مسیر قبلی /api/user/profile در Next هیچ route/rewrite‌ای نداشت و همیشه ۴۰۴ می‌شد)
  const data = await queryFetch<{ data?: UserProfile; user?: UserProfile }>(
    "/backend/user/profile"
  );
  const profile = data.data ?? data.user;
  if (!profile) throw new Error("PROFILE_NOT_FOUND");
  return profile;
}

export function useProfile(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.user.profile(),
    queryFn: fetchProfile,
    staleTime: 60 * 1000,
    enabled: options?.enabled,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    // بک‌اند: POST /api/user/profile/update (ProfileController::update) — PATCH/مسیر دیگر 405 می‌دهد.
    // تغییر ایمیل/موبایل از این endpoint نیست — روت‌های امن /api/user/{request,verify}-email/phone-change (AccountChangeController).
    mutationFn: async (body: Partial<UserProfile>) => {
      const res = await queryFetch<{ data?: UserProfile; message?: string }>(
        "/backend/user/profile/update",
        {
          method: "POST",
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

/**
 * تکمیل اجباری پروفایل (نام و نام‌خانوادگی) پس از ورود.
 * ایمیل/موبایل از این مسیر تغییر نمی‌کنند؛ فقط نام‌ها.
 */
export function useCompleteProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { first_name: string; last_name: string }) => {
      const res = await queryFetch<{ user?: UserProfile; message?: string }>(
        "/backend/user/profile/complete",
        { method: "POST", body: JSON.stringify(body) }
      );
      if (!res.user) throw new Error(res.message ?? "PROFILE_COMPLETE_FAILED");
      return res.user;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.user.profile() });
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}
