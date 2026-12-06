"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { AdminPanelLoading } from "@/components/molecules/dashboard/PanelLoadState";
import { AdminBannerForm } from "@/components/organisms/admin/AdminBannerForm";
import { ADMIN_PRODUCT_PAGE_STACK_CLASS } from "@/components/organisms/admin/AdminProductForm";
import {
  useAdminBanner,
  useUpdateAdminBanner,
  type AdminBannerFormValues,
} from "@/hooks/queries/use-admin-banners";
import { appToast } from "@/lib/toast";

/** فرم ویرایش بنر موجود */
export function AdminBannerEditPanel() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { data: banner, isLoading } = useAdminBanner(id);
  const update = useUpdateAdminBanner(id);
  const [serverError, setServerError] = useState<string | null>(null);

  const submit = (values: AdminBannerFormValues) => {
    setServerError(null);
    update.mutate(values, {
      onSuccess: () => {
        appToast.success("بنر با موفقیت ذخیره شد.");
        router.push("/admin/banners");
      },
      onError: (e) => setServerError(e.message),
    });
  };

  if (isLoading || !banner) {
    return <AdminPanelLoading />;
  }

  return (
    <div className={ADMIN_PRODUCT_PAGE_STACK_CLASS}>
      <AdminBannerForm
        key={banner.id}
        title="ویرایش بنر"
        initial={banner}
        submitLabel="ذخیره تغییرات"
        pending={update.isPending}
        serverError={serverError}
        onSubmit={submit}
        onCancel={() => router.push("/admin/banners")}
        onBack={() => router.back()}
      />
    </div>
  );
}
