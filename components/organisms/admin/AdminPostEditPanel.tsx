"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { AdminPostForm } from "@/components/organisms/admin/AdminPostForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { useAdminPost, useUpdatePost, type AdminPostFormValues } from "@/hooks/queries/use-admin-posts";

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
    return <AdminPanelLoading />;
  }

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <AdminPostForm
        key={post.id}
        title="ویرایش مقاله"
        onBack={() => router.back()}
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
