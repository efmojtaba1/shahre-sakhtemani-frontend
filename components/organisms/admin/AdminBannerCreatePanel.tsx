"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminBannerForm } from "@/components/organisms/admin/AdminBannerForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/product-form/form-classes";
import { useCreateAdminBanner, type AdminBannerFormValues } from "@/hooks/queries/use-admin-banners";
import { mutationErrorMessage } from "@/lib/query/mutation-error";
import { appToast } from "@/lib/toast";

/** فرم ایجاد بنر جدید */
export function AdminBannerCreatePanel() {
  const router = useRouter();
  const create = useCreateAdminBanner();
  const [serverError, setServerError] = useState<string | null>(null);

  const submit = (values: AdminBannerFormValues) => {
    setServerError(null);
    create.mutate(values, {
      onSuccess: () => {
        appToast.success("بنر با موفقیت ایجاد شد.");
        router.push("/admin/banners");
      },
      onError: (e) => {
        const message = mutationErrorMessage(
          e,
          "خطا در ایجاد بنر",
          "درخواست ایجاد بنر طول کشید؛ دوباره تلاش کنید"
        );
        setServerError(message);
        appToast.error(message);
      },
    });
  };

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <AdminBannerForm
        title="ایجاد بنر جدید"
        onBack={() => router.back()}
        submitLabel="ذخیره بنر"
        pending={create.isPending}
        serverError={serverError}
        onSubmit={submit}
      />
    </div>
  );
}
