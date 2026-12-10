import type { ContactFormData, ContactFormResponse } from "@/types/contact";
import { queryFetch } from "@/lib/query/fetcher";

/**
 * ارسال فرم تماس به بک‌اند لاراول (POST /contact)
 */
export async function submitContactForm(
  data: ContactFormData
): Promise<ContactFormResponse> {
  return queryFetch<ContactFormResponse>("/backend/contact", {
    method: "POST",
    body: JSON.stringify(data),
  });
}
