"use client";

import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { useRouter, useParams } from "next/navigation";
import { useState } from "react";
import { AdminPostForm } from "@/components/organisms/admin/AdminPostForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { useAdminPost, useUpdatePost, type AdminPostFormValues } from "@/hooks/queries/use-admin-posts";
import { mutationErrorMessage } from "@/lib/query/mutation-error";
import { appToast } from "@/lib/toast";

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
      onSuccess: () => {
        appToast.success("تغییرات مقاله ذخیره شد.");
        router.push("/admin/posts");
      },
      onError: (e) => {
        const message = mutationErrorMessage(
          e,
          "خطا در ذخیره مقاله",
          "درخواست ذخیره مقاله طول کشید؛ دوباره تلاش کنید"
        );
        // خطای اعتبارسنجی سرور (۴۲۲) مثل ولیدیشن فرم درجا نشان داده می‌شود، نه toast
        const status = (e as unknown as { status?: number }).status;
        setServerError(message);
        if (status !== 422) appToast.error(message);
      },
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
