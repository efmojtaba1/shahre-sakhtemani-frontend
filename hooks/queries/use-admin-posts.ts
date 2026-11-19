"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch, withAuthFormHeader } from "@/lib/query/fetcher";
import { ADMIN_WRITE_TIMEOUT_MS } from "@/lib/query/fetcher";

export interface AdminPostTag {
  id: number;
  name?: string;
  slug?: string;
}

export interface AdminPostStatus {
  value: number | null;
  label: string | null;
  color?: string | null;
}

export interface AdminPostGalleryImage {
  id: number;
  url: string;
  alt: string | null;
}

export interface AdminPostProduct {
  id: number;
  name: string;
  slug: string | null;
  image_url: string | null;
}

export interface AdminPostAuthor {
  id: number;
  name: string;
  avatar: string | null;
}

export interface AdminPost {
  id: number;
  title: string | null;
  slug: string | null;
  content: string | null;
  status: AdminPostStatus | number | null;
  image_url: string | null;
  image_alt?: string | null;
  published_at?: string | null;
  author?: AdminPostAuthor | null;
  tags?: AdminPostTag[];
  gallery?: AdminPostGalleryImage[];
  products?: AdminPostProduct[];
  created_at_jalali: string | null;
  translations?: Record<string, { title?: string; slug?: string; content?: string }>;
}

export interface AdminPostGalleryItem {
  path: string;
  alt: string;
}

export interface AdminPostFormValues {
  title: string;
  content: string;
  slug?: string;
  status: number;
  publishedAt?: string | null;
  tags: number[];
  coverPath?: string | null;
  coverAlt?: string;
  gallery: AdminPostGalleryItem[];
  productIds: number[];
}

export type AdminPostProductSearchItem = AdminPostProduct;

function toFormData(v: AdminPostFormValues): FormData {
  const fd = new FormData();
  fd.append("fa[title]", v.title);
  fd.append("fa[content]", v.content);
  if (v.slug) fd.append("fa[slug]", v.slug);
  fd.append("status", String(v.status));
  if (v.publishedAt) fd.append("published_at", v.publishedAt);
  v.tags.forEach((t) => fd.append("tags[]", String(t)));
  if (v.coverPath) {
    fd.append("cover_path", v.coverPath);
    fd.append("cover_alt", v.coverAlt ?? "");
  }
  fd.append("gallery_sync", "1");
  v.gallery.forEach((item, i) => {
    fd.append(`gallery[${i}][path]`, item.path);
    fd.append(`gallery[${i}][alt]`, item.alt);
  });
  fd.append("product_sync", "1");
  v.productIds.forEach((id) => fd.append("product_ids[]", String(id)));
  return fd;
}

async function readError(res: Response, fallback: string): Promise<string> {
  const data = (await res.json().catch(() => ({}))) as {
    message?: string;
    errors?: Record<string, string[]>;
  };
  const firstFieldError = Object.values(data.errors ?? {}).flat()[0];
  return firstFieldError ?? data.message ?? fallback;
}

export function useAdminPosts() {
  return useQuery({
    queryKey: queryKeys.admin.posts(),
    queryFn: async () => {
      const res = await queryFetch<Record<string, unknown>>(
        "/backend/admin/posts?per_page=100"
      );
      const payload = res?.data;
      if (Array.isArray(payload)) return payload as AdminPost[];
      if (payload && typeof payload === "object") {
        const inner = (payload as { data?: unknown }).data;
        if (Array.isArray(inner)) return inner as AdminPost[];
      }
      return [];
    },
    staleTime: 60 * 1000,
  });
}

export function useAdminPost(id: number) {
  return useQuery({
    queryKey: [...queryKeys.admin.posts(), id],
    queryFn: async () => {
      const res = await queryFetch<Record<string, unknown>>(
        `/backend/admin/posts/${id}`
      );
      const payload = res?.data ?? res;
      return payload as AdminPost;
    },
    enabled: !!id,
    staleTime: 60 * 1000,
  });
}

export function useAdminPostProductSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["admin", "postProductSearch", term] as const,
    queryFn: ({ signal }) =>
      queryFetch<{ data: AdminPostProductSearchItem[] }>(
        `/backend/admin/post-products/search?q=${encodeURIComponent(term)}`,
        { signal }
      ).then((res) => res.data ?? []),
    enabled: term.length > 0,
    staleTime: 30 * 1000,
    placeholderData: (previousData) => previousData,
  });
}

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: AdminPostFormValues) => {
      const res = await fetch("/backend/admin/posts", {
        method: "POST",
        headers: withAuthFormHeader(),
        body: toFormData(values),
      });
      if (!res.ok) throw new Error(await readError(res, "خطا در ایجاد مقاله"));
      return (await res.json()) as { data?: AdminPost };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posts() });
    },
  });
}

export function useUpdatePost(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: AdminPostFormValues) => {
      const fd = toFormData(values);
      fd.append("_method", "PUT");
      const res = await fetch(`/backend/admin/posts/${id}`, {
        method: "POST",
        headers: withAuthFormHeader(),
        body: fd,
      });
      if (!res.ok) throw new Error(await readError(res, "خطا در به‌روزرسانی مقاله"));
      return (await res.json()) as { data?: AdminPost };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posts() });
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const res = await fetch(`/backend/admin/posts/${id}`, {
        method: "DELETE",
        headers: withAuthFormHeader(),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(data.message ?? "خطا در حذف مقاله");
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.admin.posts() });
    },
  });
}

export { ADMIN_WRITE_TIMEOUT_MS };
