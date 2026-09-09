import type { SupplierApplicationFormData } from "@/types/supplier-application-form";
import { queryFetch } from "@/lib/query/fetcher";

export interface UserSupplierApplicationRow {
  id: number;
  tracking_code: string;
  shop_name: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface SupplierApplicationResponse {
  success: boolean;
  message: string;
  data?: UserSupplierApplicationRow;
}

/**
 * ثبت درخواست همکاری تأمین‌کننده
 */
export async function submitSupplierApplication(
  data: SupplierApplicationFormData
): Promise<SupplierApplicationResponse> {
  const json = await queryFetch<SupplierApplicationResponse>(
    "/api/supplier-application",
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );

  if (!json.success) {
    throw new Error(json.message ?? "ثبت درخواست با خطا مواجه شد.");
  }

  return json;
}

export async function fetchUserSupplierApplications(): Promise<
  UserSupplierApplicationRow[]
> {
  const res = await queryFetch<{ data: UserSupplierApplicationRow[] }>(
    "/api/user/supplier-applications"
  );
  return res.data ?? [];
}
