/** داده ارسالی فرم تماس (جدول contact_us) */
export interface ContactFormData {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

/** پاسخ API تماس */
export interface ContactFormResponse {
  success: boolean;
  message: string;
}
