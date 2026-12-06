"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminBannerForm } from "@/components/organisms/admin/AdminBannerForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/AdminProductForm";
import { useCreateAdminBanner, type AdminBannerFormValues } from "@/hooks/queries/use-admin-banners";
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
      onError: (e) => setServerError(e.message),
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
        onCancel={() => router.push("/admin/banners")}
      />
    </div>
  );
}
