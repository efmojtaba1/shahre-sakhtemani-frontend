"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import { queryFetch, withAuthHeader } from "@/lib/query/fetcher";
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

export interface AdminPost {
  id: number;
  title: string | null;
  slug: string | null;
  content: string | null;
  status: AdminPostStatus | number | null;
  image_url: string | null;
  tags?: AdminPostTag[];
  created_at_jalali: string | null;
  translations?: Record<string, { title?: string; slug?: string; content?: string }>;
}

export interface AdminPostFormValues {
  title: string;
  content: string;
  slug?: string;
  status: number;
  tags: number[];
  image: File | null;
  imageChanged: boolean;
}

function toFormData(v: AdminPostFormValues): FormData {
  const fd = new FormData();
  fd.append("fa[title]", v.title);
  fd.append("fa[content]", v.content);
  if (v.slug) fd.append("fa[slug]", v.slug);
  fd.append("status", String(v.status));
  v.tags.forEach((t) => fd.append("tags[]", String(t)));
  if (v.image) fd.append("image", v.image);
  return fd;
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

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: AdminPostFormValues) => {
      const res = await fetch("/backend/admin/posts", {
        method: "POST",
        headers: withAuthHeader(),
        body: toFormData(values),
        signal: undefined,
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: AdminPost;
      };
      if (!res.ok) {
        throw new Error(data.message ?? "خطا در ایجاد مقاله");
      }
      return data;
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
        headers: withAuthHeader(),
        body: fd,
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
        data?: AdminPost;
      };
      if (!res.ok) {
        throw new Error(data.message ?? "خطا در به‌روزرسانی مقاله");
      }
      return data;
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
        headers: withAuthHeader(),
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
