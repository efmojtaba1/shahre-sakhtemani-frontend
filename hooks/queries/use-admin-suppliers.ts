"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { queryKeys } from "@/lib/query/keys";
import { fetchAllPages } from "@/lib/query/fetch-all";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch } from "@/lib/query/fetcher";
import type { MockSupplierApplication } from "@/data/mock-panel-data";

/**
 * شکل خام پاسخ SupplierResource از بک‌اند.
 * بک‌اند status را آبجکت و فیلدهای همکاری را جدا برمی‌گرداند؛ این لایه آن را
 * به شکل تایپ‌شده‌ای که کامپوننت‌های پنل انتظار دارند نگاشت می‌کند.
 */
type AdminSupplierApiRow = {
  id: number;
  user?: { id?: number; name?: string; email?: string } | null;
  full_name?: string | null;
  shop_name?: string | null;
  national_id?: string | null;
  economic_code?: string | null;
  /** فروشگاه خودی پلتفرم — اطلاعاتش از تنظیمات کلی خوانده می‌شود */
  is_platform_store?: boolean | null;
  mobile?: string | null;
  /** شماره تماس اضطراری کاربر پشت رکورد همکار */
  secondary_phone?: string | null;
  postal_code?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  province?: string | null;
  city_id?: number | null;
  province_id?: number | null;
  status?: { id?: number; label?: string } | null;
  status_key?: string | null;
  account_active?: boolean | null;
  cooperation_role?: string | null;
  cooperation_role_id?: number | null;
  admin_note?: string | null;
  is_on_vacation?: boolean;
  bank_details?: {
    bank_name?: string | null;
    bank_account_name?: string | null;
    card_number?: string | null;
    iban?: string | null;
    is_complete?: boolean;
  };
  wallet?: {
    total_balance?: number;
    withdrawable_balance?: number;
    pending_balance?: number;
  } | null;
  has_document?: boolean;
  created_at?: string | null;
};

const STATUS_MAP: Record<string, MockSupplierApplication["status"]> = {
  pending: "pending",
  // «نیاز به اصلاح» هم منتظر اقدام است؛ در لیست درخواست‌ها نمایش داده می‌شود.
  need_correction: "pending",
  approved: "approved",
  rejected: "rejected",
};

export function mapAdminSupplierRow(
  row: AdminSupplierApiRow
): MockSupplierApplication {
  return {
    id: row.id,
    user_id: row.user?.id ?? undefined,
    full_name: row.full_name ?? row.user?.name ?? row.shop_name ?? "—",
    national_id: row.national_id ?? undefined,
    economic_code: row.economic_code ?? undefined,
    shop_name: row.shop_name ?? "—",
    is_platform_store: row.is_platform_store ?? false,
    status: STATUS_MAP[row.status_key ?? ""] ?? "pending",
    account_active: row.account_active ?? undefined,
    created_at: row.created_at ?? "",
    mobile: row.mobile ?? undefined,
    secondary_phone: row.secondary_phone ?? undefined,
    email: row.email ?? row.user?.email ?? undefined,
    province: row.province ?? undefined,
    city: row.city ?? undefined,
    postal_code: row.postal_code ?? undefined,
    address: row.address ?? undefined,
    cooperation_role: row.cooperation_role ?? undefined,
    cooperation_role_id: row.cooperation_role_id ?? undefined,
    province_id: row.province_id ?? undefined,
    city_id: row.city_id ?? undefined,
    bank_details: row.bank_details,
    // پیش‌نمایش مدرک نیاز به هدر احراز هویت دارد؛ فعلاً فقط وجود مدرک منتقل می‌شود.
    documents: undefined,
  };
}

async function fetchSuppliers(signal?: AbortSignal): Promise<MockSupplierApplication[]> {
  const rows = await fetchAllPages<AdminSupplierApiRow>("/backend/admin/suppliers", {
    signal,
  });
  return rows.map(mapAdminSupplierRow);
}

async function fetchSupplier(id: string): Promise<MockSupplierApplication | null> {
  const data = await queryFetch<{ data: AdminSupplierApiRow }>(
    `/backend/admin/suppliers/${id}`
  );
  return data.data ? mapAdminSupplierRow(data.data) : null;
}

export function useQuickCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      full_name: string;
      mobile: string;
      national_id?: string;
      economic_code?: string;
    }) => {
      const res = await queryFetch<{ data: AdminSupplierApiRow }>(
        "/backend/admin/suppliers/quick",
        {
          method: "POST",
          body: JSON.stringify(payload),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return mapAdminSupplierRow(res.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
      // همکار تازه، طرف حساب هم دارد
      qc.invalidateQueries({ queryKey: queryKeys.admin.parties() });
    },
  });
}

export function useAdminSuppliers() {
  return useQuery({
    queryKey: queryKeys.admin.suppliers(),
    queryFn: ({ signal }) => fetchSuppliers(signal),
    staleTime: 60 * 1000,
  });
}

export function useAdminSupplier(id: string) {
  return useQuery({
    queryKey: queryKeys.admin.supplier(id),
    queryFn: () => fetchSupplier(id),
    enabled: !!id,
  });
}

function patchSupplierInCache(
  qc: ReturnType<typeof useQueryClient>,
  id: number,
  patch: Partial<MockSupplierApplication>
) {
  qc.setQueryData<MockSupplierApplication[]>(
    queryKeys.admin.suppliers(),
    (old) => old?.map((a) => (a.id === id ? { ...a, ...patch } : a))
  );
  qc.setQueryData<MockSupplierApplication | null>(
    queryKeys.admin.supplier(String(id)),
    (old) => (old ? { ...old, ...patch } : old)
  );
}

function patchSupplierStatus(
  qc: ReturnType<typeof useQueryClient>,
  id: number,
  status: "approved" | "rejected"
) {
  const patch: Partial<MockSupplierApplication> = { status };
  if (status === "approved") {
    patch.account_active = true;
  }
  patchSupplierInCache(qc, id, patch);
}

export type CreateAdminSupplierBody = {
  full_name: string;
  national_id: string;
  shop_name: string;
  mobile: string;
  /** شماره تماس اضطراری (اختیاری) */
  secondary_phone?: string;
  email: string;
  cooperation_role_id: number;
  cooperation_role_label: string;
  province?: string;
  city?: string;
  /** شناسهٔ شهر انبار — بک‌اند بدون آن هزینهٔ ارسال را نمی‌تواند حساب کند */
  city_id?: number;
  postal_code?: string;
  address?: string;
  /** کد اقتصادی همکار (برای فاکتور خرید و گزارش‌ها) */
  economic_code?: string;
  /** اطلاعات بانکی (ردیف سوم فرم همکار) */
  bank_name?: string;
  bank_account_name?: string;
  bank_card_number?: string;
  bank_iban?: string;
  documents?: { label: string; url: string }[];
};

export function useCreateAdminSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateAdminSupplierBody) => {
      const data = await queryFetch<{ data: AdminSupplierApiRow }>(
        "/backend/admin/suppliers",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return data.data ? mapAdminSupplierRow(data.data) : null;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
      // همکار تازه، طرف حساب هم دارد
      qc.invalidateQueries({ queryKey: queryKeys.admin.parties() });
    },
  });
}

export function useApproveSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/suppliers/${id}/approve`, {
        method: "POST",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: (_data, id) => {
      patchSupplierStatus(qc, id, "approved");
      void qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
    },
  });
}

export type RejectSupplierInput = { id: number; reason?: string };

export function useRejectSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: RejectSupplierInput) =>
      queryFetch(`/backend/admin/suppliers/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // دلیل رد در admin_note ذخیره می‌شود (بک‌اند همان مسیر verify را صدا می‌زند)
        body: JSON.stringify({ admin_note: reason ?? "" }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: (_data, { id }) => {
      patchSupplierStatus(qc, id, "rejected");
      void qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
    },
  });
}

export function useUpdateSupplierAccountActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      active,
    }: {
      id: number;
      active: boolean;
    }) => {
      const data = await queryFetch<{ data: AdminSupplierApiRow }>(
        `/backend/admin/suppliers/${id}/account-status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active }),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return data.data ? mapAdminSupplierRow(data.data) : null;
    },
    /**
     * تغییر وضعیت بدون لودینگ: کش قبل از پاسخ سرور پچ می‌شود تا بج وضعیت
     * همان لحظه عوض شود. اسنپ‌شات برای بازگردانی در خطا نگه داشته می‌شود.
     * بعد از موفقیت refetch نمی‌زنیم تا «در حال بروزرسانی» ظاهر نشود؛ پاسخ
     * سرور خودش مقدار نهایی account_active را پچ می‌کند.
     */
    onMutate: async ({ id, active }) => {
      await qc.cancelQueries({ queryKey: queryKeys.admin.suppliers() });
      const prevList = qc.getQueryData<MockSupplierApplication[]>(
        queryKeys.admin.suppliers()
      );
      const prevOne = qc.getQueryData<MockSupplierApplication | null>(
        queryKeys.admin.supplier(String(id))
      );
      patchSupplierInCache(qc, id, { account_active: active });
      return { prevList, prevOne };
    },
    onSuccess: (app, vars) => {
      // پاسخ سرور مرجع است؛ اگر account_active برنگشت از مقدار درخواستی استفاده کن
      patchSupplierInCache(qc, vars.id, {
        account_active: app?.account_active ?? vars.active,
      });
    },
    onError: (error, vars, ctx) => {
      // بازگردانی به وضعیت قبل از کلیک
      if (ctx?.prevList !== undefined) {
        qc.setQueryData(queryKeys.admin.suppliers(), ctx.prevList);
      }
      if (ctx?.prevOne !== undefined) {
        qc.setQueryData(
          queryKeys.admin.supplier(String(vars.id)),
          ctx.prevOne
        );
      }
      toast.error(
        error instanceof Error
          ? error.message
          : "تغییر وضعیت حساب همکار انجام نشد."
      );
    },
  });
}

export type UpdateAdminSupplierBody = {
  full_name: string;
  national_id: string;
  shop_name: string;
  mobile: string;
  secondary_phone?: string;
  email?: string;
  cooperation_role_id?: number;
  province: string;
  city: string;
  postal_code?: string;
  address: string;
  economic_code?: string;
  /** اطلاعات بانکی (ردیف سوم فرم همکار) */
  bank_name?: string;
  bank_account_name?: string;
  bank_card_number?: string;
  bank_iban?: string;
  documents?: { label: string; url: string }[];
};

/**
 * ویرایش اطلاعات همکار از پنل ادمین.
 * بک‌اند هم رکورد کاربر (هویت/تماس/آدرس) و هم رکورد تامین‌کننده
 * (نام فروشگاه، کد ملی، شهر انبار، زمینه همکاری) را به‌روزرسانی می‌کند.
 */
export function useUpdateAdminSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      body,
    }: {
      id: number;
      body: UpdateAdminSupplierBody;
    }) => {
      const data = await queryFetch<{ data: AdminSupplierApiRow }>(
        `/backend/admin/suppliers/${id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
        }
      );
      return data.data ? mapAdminSupplierRow(data.data) : null;
    },
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: queryKeys.admin.suppliers() });
      void qc.invalidateQueries({
        queryKey: queryKeys.admin.supplier(String(vars.id)),
      });
      // هویت طرف حساب متصل هم از همین فرم عوض می‌شود؛ کش ۶۰ ثانیه‌ای لیست
      // طرف حساب‌ها نباید مقدار قدیمی (موبایل/نام) نشان بدهد.
      void qc.invalidateQueries({ queryKey: queryKeys.admin.parties() });
    },
    // onError عمدا اینجا نیست: فرم AdminSupplierCreatePanel خودش خطای سرور را
    // هندل می‌کند (تکراری‌ها توست اختصاصی، بقیه پیام داخل فرم)؛ توست اینجا
    // باعث نمایش دو پیغام یکسان برای کد ملی/موبایل تکراری می‌شد.
  });
}
