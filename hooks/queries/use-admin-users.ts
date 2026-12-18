"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch } from "@/lib/query/fetcher";
import {
  normalizeAdminUser,
  ACCOUNT_STATUS_TO_API,
  type AdminUserAccountStatus,
} from "@/lib/admin-user-status";
import type { MockAdminUser } from "@/data/mock-panel-data";

export type CreateAdminUserBody = {
  name: string;
  /** ایمیل اختیاری — تنها راه بازیابی/اطلاع‌رسانی؛ رمز از این فرم ارسال نمی‌شود */
  email?: string | null;
  national_code?: string | null;
  mobile?: string;
  /** شماره تماس اضطراری — اختیاری */
  secondary_phone?: string | null;
  province_id?: number | null;
  city_id?: number | null;
  role?: string;
  province?: string;
  city?: string;
  postal_code?: string | null;
  street_address?: string | null;
  shop_name?: string;
  /** اطلاعات بانکی (اختیاری) */
  bank_name?: string | null;
  bank_account_name?: string | null;
  bank_card_number?: string | null;
  bank_iban?: string | null;
};

/** مدرک آپلودشدهٔ کاربر — بک‌اند فقط شناسه/نوع/برچسب می‌فرستد، نه آدرس فایل */
export type AdminUserDocument = {
  id: number;
  /** کلید DocumentType در بک‌اند (national_card_front، business_license، …) */
  type: string;
  /** برچسب فارسی آماده از بک‌اند */
  label: string;
  mime_type?: string;
  is_image?: boolean;
};

/** کاربر ایجادشده — UserResource بک‌اند phone می‌فرستد (نه mobile) */
export type CreatedAdminUser = MockAdminUser & { phone?: string };

export type AdminUserProfile = CreatedAdminUser & {
  province_id?: number | null;
  city_id?: number | null;
  /** تاریخ عضویت شمسی آماده از بک‌اند (UserResource.created_at_jalali) */
  created_at_jalali?: string | null;
  /** مدارک آپلودشده — برای دکمه‌های «مشاهده مدرک» در فرم مشاهده کاربر */
  documents?: AdminUserDocument[];
  /** اطلاعات بانکی (UserResource.bank_details) */
  bank_details?: {
    bank_name?: string | null;
    bank_account_name?: string | null;
    card_number?: string | null;
    iban?: string | null;
  };
};

type AdminUserApiResponse = Omit<Partial<MockAdminUser>, "email"> & {
  id: number;
  email?: string | null;
  role?: string;
  roles?: Array<string | { name?: string; slug?: string; label?: string | null }>;
  first_name?: string;
  last_name?: string | null;
  phone?: string;
  secondary_phone?: string | null;
  /** نام فروشگاه — فقط برای نقش‌های همکاری (از supplier_translations) */
  shop_name?: string | null;
  /** اطلاعات بانکی کاربر */
  bank_details?: {
    bank_name?: string | null;
    bank_account_name?: string | null;
    card_number?: string | null;
    iban?: string | null;
  };
  /** تاریخ عضویت شمسی آماده — بک‌اند created_at خام را در UserResource نمی‌فرستد */
  created_at_jalali?: string | null;
  documents?: AdminUserDocument[];
  address?: {
    province_id: number;
    province: string | null;
    city_id: number;
    city: string | null;
    postal_code: string | null;
    street_address: string | null;
  } | null;
};

function normalizeAdminUserProfile(user: AdminUserApiResponse): AdminUserProfile {
  const normalized = normalizeAdminUser({
    ...user,
    name: user.name ?? ([user.first_name, user.last_name].filter(Boolean).join(" ") || user.phone || ""),
    email: user.email ?? "",
  });
  return {
    ...normalized,
    mobile: user.mobile ?? user.phone ?? "",
    secondary_phone: user.secondary_phone ?? "",
    province_id: user.address?.province_id ?? null,
    province: user.address?.province ?? "",
    city_id: user.address?.city_id ?? null,
    city: user.address?.city ?? "",
    postal_code: user.address?.postal_code ?? "",
    street_address: user.address?.street_address ?? "",
    // نام فروشگاه از رکورد تامین‌کننده می‌آید — فرم ویرایش نقش همکاری آن را
    // نشان می‌دهد و باید مقدار فعلی‌اش را داشته باشد.
    shop_name: user.shop_name ?? "",
    created_at_jalali: user.created_at_jalali ?? null,
    documents: Array.isArray(user.documents) ? user.documents : [],
    bank_details: user.bank_details ?? undefined,
  };
}

async function fetchAdminUser(id: string): Promise<AdminUserProfile | null> {
  const data = await queryFetch<{ data: AdminUserApiResponse }>(
    `/backend/admin/users/${id}`
  );
  return data.data ? normalizeAdminUserProfile(data.data) : null;
}

export function useAdminUser(id: number | null) {
  return useQuery({
    queryKey: queryKeys.admin.user(id ?? ""),
    queryFn: () => fetchAdminUser(String(id)),
    enabled: id != null,
  });
}

export async function fetchAdminUserProfile(id: number): Promise<AdminUserProfile> {
  const data = await queryFetch<{ data: AdminUserApiResponse }>(
    `/backend/admin/users/${id}`
  );
  return normalizeAdminUserProfile(data.data);
}

export function useCreateAdminUser() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ body, posCustomer = false }: { body: CreateAdminUserBody; posCustomer?: boolean }) => {
      const data = await queryFetch<{ data: MockAdminUser }>(
        posCustomer ? "/backend/admin/pos/customers" : "/backend/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      return normalizeAdminUserProfile(data.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.users() });
    },
  });
}

/** ثبت کاربر با مدارک — multipart (فایل‌ها با کلید documents[type]) */
export function useCreateAdminUserWithDocuments() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ body, documents, posCustomer = false }: { body: CreateAdminUserBody; documents: Record<string, File>; posCustomer?: boolean }) => {
      const fd = new FormData();
      for (const [key, value] of Object.entries(body)) {
        if (value !== undefined && value !== null) fd.append(key, String(value));
      }
      for (const [type, file] of Object.entries(documents)) {
        fd.append(`documents[${type}]`, file);
      }
      const data = await queryFetch<{ data: MockAdminUser }>(
        posCustomer ? "/backend/admin/pos/customers" : "/backend/admin/users", {
        method: "POST",
        body: fd,
      });
      return normalizeAdminUserProfile(data.data);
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
      const data = await queryFetch<{ data: AdminUserApiResponse }>(
        `/backend/admin/users/${userId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      return normalizeAdminUserProfile(data.data);
    },
    onSuccess: (user) => {
      // ادغام روی کش به‌جای جایگزینی کامل: پاسخ PATCH فقط فیلدهای فرم ویرایش
      // را دارد و `documents` را حمل نمی‌کند؛ جایگزینی کامل، فهرست مدارکِ
      // کش‌شدهٔ فرم مشاهده را با [] بازنویسی می‌کرد و دکمه‌های «مشاهدهٔ مدرک»
      // همان لحظه ناپدید می‌شدند.
      qc.setQueryData<AdminUserProfile | undefined>(
        queryKeys.admin.user(user.id),
        (prev) =>
          prev
            ? {
                ...prev,
                ...user,
                // اگر پاسخ سرور مدارک را ندارد، فهرست قبلی حفظ شود
                documents: user.documents?.length ? user.documents : prev.documents,
              }
            : user
      );
      qc.setQueryData<MockAdminUser[]>(queryKeys.admin.users(), (prev) =>
        prev?.map((item) => (item.id === user.id ? user : item))
      );
      qc.invalidateQueries({ queryKey: queryKeys.admin.users() });
      qc.invalidateQueries({ queryKey: ["admin", "pos", "customers"] });
    },
  });
}

/**
 * ویرایش کاربر همراه آپلود مدارک — وقتی نقش کاربر عادی به نقش نیازمند مدرک
 * تغییر میکند، مدارک انتخابشده همان لحظه با PATCH multipart ارسال میشوند.
 */
export function useUpdateAdminUserWithDocuments() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      body,
      documents,
    }: {
      userId: number;
      body: CreateAdminUserBody;
      documents: Record<string, File>;
    }) => {
      const fd = new FormData();
      for (const [key, value] of Object.entries(body)) {
        if (value !== undefined && value !== null) fd.append(key, String(value));
      }
      for (const [type, file] of Object.entries(documents)) {
        fd.append(`documents[${type}]`, file);
      }
      const data = await queryFetch<{ data: AdminUserApiResponse }>(
        `/backend/admin/users/${userId}`,
        { method: "PATCH", body: fd }
      );
      return normalizeAdminUserProfile(data.data);
    },
    onSuccess: (user) => {
      qc.setQueryData<AdminUserProfile | undefined>(
        queryKeys.admin.user(user.id),
        (prev) =>
          prev
            ? { ...prev, ...user, documents: user.documents?.length ? user.documents : prev.documents }
            : user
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
      // پاسخ change-status فقط فیلد وضعیت را دارد؛ ادغام تا آدرس/مدارکِ
      // کش‌شده از بین نرود و دکمه‌های مدارک بعد از تغییر وضعیت پاک نشوند.
      qc.setQueryData<AdminUserProfile | undefined>(
        queryKeys.admin.user(user.id),
        (prev) => (prev ? { ...prev, ...user } : prev)
      );
      qc.setQueryData<MockAdminUser[]>(queryKeys.admin.users(), (prev) =>
        prev?.map((u) => (u.id === user.id ? user : u))
      );
      qc.invalidateQueries({ queryKey: queryKeys.admin.users() });
    },
  });
}
