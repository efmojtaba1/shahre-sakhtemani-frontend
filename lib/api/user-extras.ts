/**
 * User API extras — tickets, reviews, account changes (بخش‌های جامانده UI).
 */
import { api } from "@/lib/api/client";

export interface UserTicket {
  id: number;
  subject: string;
  department: string;
  status?: string;
  created_at?: string;
  [k: string]: unknown;
}

export const userExtrasApi = {
  tickets: {
    list: () => api.get("/user/tickets").then((r) => r.data),
    single: (id: number) => api.get(`/user/tickets/${id}`).then((r) => r.data),
    create: (fd: FormData) =>
      api
        .post("/user/tickets", fd, { headers: { "Content-Type": "multipart/form-data" } })
        .then((r) => r.data),
  },
  reviews: {
    create: (payload: { order_id: number; product_id: number; rating: number; comment?: string }) =>
      api.post("/user/reviews", payload).then((r) => r.data),
  },
  accountChanges: {
    requestPhoneChange: (phone: string) =>
      api.post("/user/request-phone-change", { phone }).then((r) => r.data),
    verifyPhoneChange: (code: string) =>
      // بک‌اند فیلد otp را اعتبارسنجی می‌کند
      api.post("/user/verify-phone-change", { otp: code }).then((r) => r.data),
    requestEmailChange: (payload: { email: string; password?: string; password_confirmation?: string }) =>
      api.post("/user/request-email-change", payload).then((r) => r.data),
    verifyEmailChange: (code: string) =>
      api.post("/user/verify-email-change", { code }).then((r) => r.data),
  },
  supplierExtras: {
    analyticsSummary: () => api.get("/supplier/analytics/summary").then((r) => r.data),
    exportCsv: () => api.get("/supplier/export-csv", { responseType: "blob" }),
    toggleVacation: () => api.post("/supplier/toggle-vacation-mode").then((r) => r.data),
    location: () => api.get("/supplier/location").then((r) => r.data),
    updateLocation: (payload: Record<string, unknown>) =>
      api.post("/supplier/location", payload).then((r) => r.data),
  },
};
