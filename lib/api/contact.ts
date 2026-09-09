import type { ContactFormData, ContactFormResponse } from "@/types/contact";

/**
 * ارسال فرم تماس به API داخلی Next.js
 */
export async function submitContactForm(
  data: ContactFormData
): Promise<ContactFormResponse> {
  const res = await fetch("/api/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(data),
  });

  const json = (await res.json()) as ContactFormResponse;

  if (!res.ok) {
    throw new Error(json.message ?? "ارسال پیام با خطا مواجه شد.");
  }

  return json;
}
