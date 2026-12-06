"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { ADMIN_WRITE_TIMEOUT_MS, queryFetch, withAuthFormHeader } from "@/lib/query/fetcher";
import type { Banner, BannerType } from "@/types/models";

/** زبان‌های فرم بنر — هم‌راستا با config/translatable بک‌اند */
export const BANNER_LOCALES = ["fa", "en", "ar"] as const;
export type BannerLocale = (typeof BANNER_LOCALES)[number];

export interface BannerTranslationForm {
  title: string;
  description: string;
  buttonText: string;
}

export type BannerTranslationsForm = Record<BannerLocale, BannerTranslationForm>;

export interface AdminBannerFormValues {
  type: BannerType;
  priority: number;
  isActive: boolean;
  buttonLink: string;
  buttonIcon: string;
  /** تصویر آماده‌شده برای ارسال — فقط در صورت انتخاب فایل جدید */
  image: File | null;
  translations: BannerTranslationsForm;
}

export function emptyBannerTranslations(): BannerTranslationsForm {
  return {
    fa: { title: "", description: "", buttonText: "" },
    en: { title: "", description: "", buttonText: "" },
    ar: { title: "", description: "", buttonText: "" },
  };
}

export function bannerToFormTranslations(banner: Banner): BannerTranslationsForm {
  const out = emptyBannerTranslations();
  for (const locale of BANNER_LOCALES) {
    const t = banner.translations?.[locale];
    out[locale] = {
      title: t?.title ?? (locale === "fa" ? banner.title ?? "" : ""),
      description: t?.description ?? (locale === "fa" ? banner.description ?? "" : ""),
      buttonText: t?.button_text ?? (locale === "fa" ? banner.button_text ?? "" : ""),
    };
  }
  return out;
}

async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as {
      message?: string;
      errors?: Record<string, string[]>;
    };
    const validation = Object.values(data.errors ?? {}).flat().find(Boolean);
    return validation ?? data.message ?? fallback;
  } catch {
    return fallback;
  }
}

function buildBannerFormData(values: AdminBannerFormValues): FormData {
  const fd = new FormData();
  fd.append("type", values.type);
  fd.append("priority", String(values.priority));
  fd.append("is_active", values.isActive ? "1" : "0");
  fd.append("button_link", values.buttonLink);
  fd.append("button_icon", values.buttonIcon);
  if (values.image) fd.append("image", values.image);

  for (const locale of BANNER_LOCALES) {
    const t = values.translations[locale];
    fd.append(`${locale}[title]`, t.title);
    fd.append(`${locale}[description]`, t.description);
    fd.append(`${locale}[button_text]`, t.buttonText);
  }
  return fd;
}

/** لیست بنرهای پنل */
export function useAdminBanners() {
  return useQuery({
    queryKey: queryKeys.admin.banners(),
    queryFn: async () => {
      const res = await queryFetch<{ data: Banner[] }>("/backend/admin/banners");
      return res.data ?? [];
    },
    staleTime: 60 * 1000,
  });
}

/** یک بنر (برای فرم ویرایش) */
export function useAdminBanner(id: number) {
  return useQuery({
    queryKey: queryKeys.admin.banner(id),
    queryFn: async () => {
      const res = await queryFetch<{ data: Banner }>(`/backend/admin/banners/${id}`);
      return res.data ?? null;
    },
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function useCreateAdminBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: AdminBannerFormValues) => {
      // FormData: Content-Type را مرورگر با boundary می‌سازد (queryFetch ندهد)
      const res = await fetch("/backend/admin/banners", {
        method: "POST",
        headers: withAuthFormHeader(),
        body: buildBannerFormData(values),
      });
      if (!res.ok) throw new Error(await readError(res, "خطا در ایجاد بنر"));
      return (await res.json()) as { data: Banner };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.banners() });
      qc.invalidateQueries({ queryKey: queryKeys.shop.banners() });
    },
  });
}

export function useUpdateAdminBanner(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: AdminBannerFormValues) => {
      const fd = buildBannerFormData(values);
      // PHP بدنه multipart را برای PUT پارس نمی‌کند — method spoofing
      fd.append("_method", "PUT");
      const res = await fetch(`/backend/admin/banners/${id}`, {
        method: "POST",
        headers: withAuthFormHeader(),
        body: fd,
      });
      if (!res.ok) throw new Error(await readError(res, "خطا در به‌روزرسانی بنر"));
      return (await res.json()) as { data: Banner };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.banners() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.banner(id) });
      qc.invalidateQueries({ queryKey: queryKeys.shop.banners() });
    },
  });
}

/** تغییر سریع وضعیت فعال/غیرفعال */
export function useToggleAdminBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      queryFetch(`/backend/admin/banners/${id}`, {
        method: "POST",
        body: JSON.stringify({ _method: "PUT", is_active: isActive ? 1 : 0 }),
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.banners() });
      qc.invalidateQueries({ queryKey: queryKeys.admin.banner(id) });
      qc.invalidateQueries({ queryKey: queryKeys.shop.banners() });
    },
  });
}

export function useDeleteAdminBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      queryFetch(`/backend/admin/banners/${id}`, {
        method: "DELETE",
        timeoutMs: ADMIN_WRITE_TIMEOUT_MS,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.banners() });
      qc.invalidateQueries({ queryKey: queryKeys.shop.banners() });
    },
  });
}
