"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminPostForm, clearPostDraft } from "@/components/organisms/admin/AdminPostForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { useCreatePost, type AdminPostFormValues } from "@/hooks/queries/use-admin-posts";
import { mutationErrorMessage } from "@/lib/query/mutation-error";
import { appToast } from "@/lib/toast";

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
      onSuccess: () => {
        appToast.success("مقاله با موفقیت ایجاد شد.");
        clearPostDraft();
        router.push("/admin/posts");
      },
      onError: (e) => {
        const message = mutationErrorMessage(
          e,
          "خطا در ایجاد مقاله",
          "درخواست ایجاد مقاله طول کشید؛ دوباره تلاش کنید"
        );
        // خطای اعتبارسنجی سرور (۴۲۲) مثل ولیدیشن فرم درجا نشان داده می‌شود، نه toast
        const status = (e as unknown as { status?: number }).status;
        setServerError(message);
        if (status !== 422) appToast.error(message);
      },
    });
  };

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <AdminPostForm
        title="ایجاد مقاله جدید"
        onBack={() => router.back()}
        submitLabel="انتشار مقاله"
        pending={create.isPending}
        serverError={serverError}
        onSubmit={submit}
        onCancel={() => router.push("/admin/posts")}
      />
    </div>
  );
}
