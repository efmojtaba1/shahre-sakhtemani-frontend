import { api } from "./client";

/**
 * Checkout / order / payment endpoints — MATCHES routes/api.php:
 *   POST /payment/callback                       (درگاه بازگشت)
 *   GET  /user/orders                            (لیست سفارش‌ها)
 *   GET  /user/orders/{orderNumber}              (جزئیات)
 *   POST /user/orders/confirm-delivery/{id}
 *   POST /user/wallet/charge                     (شارژ کیف پول → درگاه)
 *   GET  /user/wallet/transactions
 *   POST /user/reviews
 *
 * NOTE: backend has NO cart resource yet — cart lives client-side (zustand)
 * and order creation + payment gateway (PaymentController@pay, gateway: zarinpal|zibal)
 * routes are being added on the backend (PaymentController exists, route pending).
 * The checkout below calls the expected endpoints and degrades gracefully.
 */

export interface CheckoutPayload {
  items: { product_id: number; qty: number; unit_price: number }[];
  coupon_code?: string;
  gateway: "zarinpal" | "zibal";
  note?: string;
}

export const checkoutApi = {
  /** coupon check/apply (real CouponController) */
  checkCoupon: (code: string, total: number) =>
    api.post("/user/coupons/check", { code, total }).then((r) => r.data),

  /** create order → returns payment redirect (zarinpal/zibal) */
  submit: (payload: CheckoutPayload) =>
    api
      .post<{ redirect_url?: string; order_number?: string; message?: string }>(
        "/user/checkout",
        payload,
      )
      .then((r) => r.data),

  /** fallback: pay an existing order (PaymentController@pay) */
  pay: (orderId: number, gateway: "zarinpal" | "zibal") =>
    api.post(`/user/orders/${orderId}/pay`, { gateway }).then((r) => r.data),
};

/** لینک پرداخت کرایهٔ باربری (متعلق به کیف پول تأمین‌کننده) */
export interface ShippingRequestPayLink {
  id: number;
  token: string;
  amount: number;
  status: string;
  url: string;
  paid_at: string | null;
}

/** درخواست استعلام کرایهٔ باربری — خروجی ShippingRequestResource بک‌اند */
export interface ShippingRequest {
  id: number;
  order_id: number;
  order_number: string | null;
  shipment_id: number;
  supplier_id: number | null;
  supplier_name: string | null;
  shipping_class: string | null;
  shipping_class_label: string | null;
  status: "pending" | "quoted" | "accepted" | "paid" | "expired" | "canceled";
  status_label: string;
  status_color: string;
  estimated_cost: number | null;
  quoted_cost: number | null;
  billable_weight: number | null;
  volume_m3: number | null;
  shipping_company: string | null;
  note: string | null;
  admin_note: string | null;
  quoted_at: string | null;
  accepted_at: string | null;
  paid_at: string | null;
  expires_at: string | null;
  is_past_due: boolean;
  is_payable: boolean;
  pay_link: ShippingRequestPayLink | null;
  destination: string | null;
  receiver: { name: string | null; phone: string | null; address: string | null } | null;
  created_at: string | null;
}

export const userApi = {
  orders: () => api.get("/user/orders").then((r) => r.data),
  order: (orderNumber: string | number) =>
    api.get(`/user/orders/${orderNumber}`).then((r) => r.data),
  confirmDelivery: (id: number) =>
    api.post(`/user/orders/confirm-delivery/${id}`).then((r) => r.data),

  /** لغو سفارش توسط مشتری — فقط تا قبل از ارسال (سرور هم دوباره چک می‌کند) */
  cancelOrder: (orderNumber: string | number) =>
    api.post(`/user/orders/${orderNumber}/cancel`).then((r) => r.data),

  /** درخواست مرجوعی اقلام یک مرسوله — تا تایید پشتیبانی بدون اثر مالی */
  requestReturn: (
    orderNumber: string | number,
    payload: {
      shipment_id?: number;
      kind?: "refund" | "exchange";
      reason?: string;
      items: { order_item_id: number; quantity: number }[];
    },
  ) =>
    api
      .post(`/user/orders/${orderNumber}/return-requests`, payload)
      .then((r) => r.data),

  /**
   * درخواست‌های استعلام کرایهٔ باربری مشتری.
   * بدون پارامتر: آخرین ۱۰۰ درخواست؛ با order_number فقط همان سفارش.
   */
  shippingRequests: (params?: {
    order_number?: string | number;
    status?: string;
    limit?: number;
  }) =>
    api
      .get<{ data: ShippingRequest[] }>("/user/shipping-requests", { params })
      .then((r) => r.data.data ?? []),

  /** پذیرش کرایهٔ اعلام‌شده — سپس پرداخت از لینک پرداخت */
  acceptShippingRequest: (id: number) =>
    api
      .post<{ message: string; data: ShippingRequest }>(
        `/user/shipping-requests/${id}/accept`,
      )
      .then((r) => r.data),

  /** درخواست مجدد استعلام برای دریافتی که مهلتش گذشته است */
  reopenShippingRequest: (id: number) =>
    api
      .post<{ message: string; data: ShippingRequest }>(
        `/user/shipping-requests/${id}/reopen`,
      )
      .then((r) => r.data),

  /* پنل پیک/راننده — routes/api/user.php: /user/courier/* */
  courierProfile: () => api.get("/user/courier/profile").then((r) => r.data),
  courierSummary: () => api.get("/user/courier/summary").then((r) => r.data),
  courierShipments: (params?: { status?: string; page?: number }) =>
    api.get("/user/courier/shipments", { params }).then((r) => r.data),
  courierEarnings: () => api.get("/user/courier/earnings").then((r) => r.data),

  walletTransactions: () =>
    api.get("/user/wallet/transactions").then((r) => r.data),
  walletWithdrawals: () =>
    api.get("/user/wallet/withdrawals").then((r) => r.data),
  /** پاسخ: { action, inputs, method } — فرم auto-submit درگاه */
  walletCharge: (amount: number, gateway: string) =>
    api
      .post<{ action: string; inputs: Record<string, string>; method: string }>(
        "/user/wallet/charge",
        { amount, gateway },
      )
      .then((r) => r.data),

  profile: () => api.get("/user/profile").then((r) => r.data),
  updateProfile: (data: Record<string, string | undefined>) =>
    api.post("/user/profile/update", data).then((r) => r.data),
  /** بک‌اند: new_password + new_password_confirmation (قانون confirmed)؛ current_password فقط اگر کاربر رمز دارد */
  changePassword: (data: {
    current_password?: string;
    new_password: string;
    new_password_confirmation: string;
  }) => api.post("/user/change-password", data).then((r) => r.data),
};
