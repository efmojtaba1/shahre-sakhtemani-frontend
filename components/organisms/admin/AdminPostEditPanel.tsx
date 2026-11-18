"use client";

import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminPostForm } from "@/components/organisms/admin/AdminPostForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/AdminProductForm";
import { useAdminPost, useUpdatePost, type AdminPostFormValues } from "@/hooks/queries/use-admin-posts";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

/**
 * فرم ویرایش مقاله موجود
 */
export function AdminPostEditPanel() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: post, isLoading } = useAdminPost(id);
  const update = useUpdatePost(id);
  const [serverError, setServerError] = useState<string | null>(null);

  const submit = (values: AdminPostFormValues) => {
    setServerError(null);
    update.mutate(values, {
      onSuccess: () => router.push("/admin/posts"),
      onError: (e) => setServerError(e.message),
    });
  };

  if (isLoading || !post) {
    return <p className="font-dana text-gray-500">در حال بارگذاری…</p>;
  }

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">ویرایش مقاله</h2>
        <button type="button" onClick={() => router.back()} className={ADMIN_SECONDARY_ACTION_CLASS}>
          <Icon name="chevron-left" className="h-4 w-4 shrink-0" />
          <span>بازگشت</span>
        </button>
      </div>
      <AdminPostForm
        key={post.id}
        initial={post}
        submitLabel="ذخیره تغییرات"
        pending={update.isPending}
        serverError={serverError}
        onSubmit={submit}
        onCancel={() => router.push("/admin/posts")}
      />
    </div>
  );
}
