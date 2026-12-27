import type { PaymentProviderOption } from "@/lib/config/integrations";

/** تنظیمات سایت که از API لاراول می‌آید */
export interface SiteSettingsDto {
  shop_name: string;
  support_email: string;
  default_locale: string;
  default_currency: string;
  min_order_amount: number;
  contact_phone: string;
  instagram_id: string;
  telegram_id: string;
  whatsapp_id: string;
  store_address: string;
  working_hours: string;
  active_payment_provider: PaymentProviderOption;
  /** درصد مالیات بر ارزش افزودهٔ اعمالی در فروش و سفارش */
  tax_rate: number;
  /** طلب پیک/راننده: درصد کرایه، حداقل و مبلغ پایه (به تفکیک نوع ارسال) */
  payout_courier_share_percent: number;
  payout_courier_min_fee: number;
  payout_courier_base_fee: number;
  payout_freight_share_percent: number;
  payout_freight_min_fee: number;
  payout_freight_base_fee: number;
  payout_default_share_percent: number;
  payout_default_min_fee: number;
  payout_default_base_fee: number;
}
