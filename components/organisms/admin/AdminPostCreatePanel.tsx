"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/atoms/Icon";
import { AdminPostForm } from "@/components/organisms/admin/AdminPostForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/AdminProductForm";
import { useCreatePost, type AdminPostFormValues } from "@/hooks/queries/use-admin-posts";
import { ADMIN_SECONDARY_ACTION_CLASS } from "@/lib/admin-secondary-action-styles";

/**
 * فرم ایجاد مقالهٔ جدید — وبلاگ
 */
export function AdminPostCreatePanel() {
  const router = useRouter();
  const create = useCreatePost();
  const [serverError, setServerError] = useState<string | null>(null);

  const submit = (values: AdminPostFormValues) => {
    setServerError(null);
    create.mutate(values, {
      onSuccess: () => router.push("/admin/posts"),
      onError: (e) => setServerError(e.message),
    });
  };

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-morabba-medium text-zinc-700 dark:text-white">ایجاد مقاله جدید</h2>
        <button type="button" onClick={() => router.back()} className={ADMIN_SECONDARY_ACTION_CLASS}>
          <Icon name="chevron-left" className="h-4 w-4 shrink-0" />
          <span>بازگشت</span>
        </button>
      </div>
      <AdminPostForm
        submitLabel="انتشار مقاله"
        pending={create.isPending}
        serverError={serverError}
        onSubmit={submit}
        onCancel={() => router.push("/admin/posts")}
      />
    </div>
  );
}
